import { createNotificationUseCase } from '../../domain/notifications';
import {
  getPaymentReferenceUseCase,
  retrievePaymentIntentUseCase,
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  finalizeTicketRefundStatusUseCase,
  getTicketOrderUseCase,
  markTicketOrderDisputedUseCase,
  markTicketOrderPaymentFailedUseCase,
  TicketingDomainError,
} from '../../domain/ticketing';
import { applyTicketRefundToPayoutApplicationUseCase } from './payouts/applyTicketRefundToPayoutApplicationUseCase';
import { recordPaidSalePayoutApplicationUseCase } from './payouts/recordPaidSalePayoutApplicationUseCase';
import { receivedAmountMinor, toTicketPaymentMethod } from './purchases/paymentIntentFacts';
import { returnUnacceptedPaymentApplicationUseCase } from './purchases/returnUnacceptedPaymentApplicationUseCase';

const LATE_REFUND = 'ticket_late_refund';
const WEBHOOK_ACTOR = { uid: 'system:webhook', admin: true };

function readMetadata(obj: Record<string, unknown>): Record<string, string> {
  return (obj.metadata as Record<string, string> | undefined) ?? {};
}

/** Sem resposta do Stripe o pedido é confirmado mesmo assim: o meio de pagamento é só informativo. */
async function paymentMethodOf(paymentIntentId: string) {
  const live = await retrievePaymentIntentUseCase(paymentIntentId).catch(() => null);
  return toTicketPaymentMethod(live?.paymentMethodType);
}

/** Pagamento que o pedido não pode mais aceitar, ou que não era dele: devolve tudo (D52). */
async function returnPayment(orderId: string, paymentIntentId: string, late: boolean) {
  const metadata = { referenceType: LATE_REFUND, orderId };
  if (!late) {
    console.error({ domain: 'payment', operation: 'reconcileTicketOrderWebhook' }, 'divergente', {
      orderId,
      paymentIntentId,
    });
    return returnUnacceptedPaymentApplicationUseCase({ paymentIntentId, metadata });
  }
  const { order } = await getTicketOrderUseCase(WEBHOOK_ACTOR, orderId);
  return returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    metadata,
    notice: {
      purchaseId: order.id,
      buyerUid: order.buyerId,
      title: order.eventSnapshot?.title || '',
      amountMinor: order.totalMinor,
    },
  });
}

async function handlePaymentSucceeded(
  paymentIntent: Record<string, unknown>,
  orderId: string
): Promise<void> {
  const paymentIntentId = String(paymentIntent.id || '');
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'succeeded');
  let confirmed: Awaited<ReturnType<typeof confirmTicketOrderPaymentUseCase>>;
  try {
    confirmed = await confirmTicketOrderPaymentUseCase({
      orderId,
      paymentId: paymentIntentId,
      paymentIntentId,
      amountMinor: receivedAmountMinor(paymentIntent),
      paymentMethod: await paymentMethodOf(paymentIntentId),
    });
  } catch (error) {
    const code = error instanceof TicketingDomainError ? error.code : null;
    if (code !== 'LATE_PAYMENT_REJECTED' && code !== 'PAYMENT_MISMATCH') throw error;
    await returnPayment(orderId, paymentIntentId, code === 'LATE_PAYMENT_REJECTED');
    return;
  }

  const { order, tickets } = confirmed;
  await recordPaidSalePayoutApplicationUseCase(paymentIntent, {
    referenceType: 'ticket_order',
    referenceId: order.id,
    code: order.code,
    grossMinor: order.totalMinor,
    serviceFeeMinor: order.serviceFeeMinor,
    platformFeeMinor: order.platformFeeMinor,
    serviceEndsAt: order.eventSnapshot?.endsAt || order.eventSnapshot?.startsAt || '',
    title: order.eventSnapshot?.title,
  });

  // O app pode ter confirmado o pedido antes do webhook; `dedupeKey` garante um aviso só.
  await createNotificationUseCase({
    recipientUid: order.buyerId,
    type: 'purchase_ticket_paid',
    params: { event: order.eventSnapshot?.title || '', count: tickets.length },
    link: { screen: 'tickets' },
    dedupeKey: `purchase_ticket_paid_${order.id}`,
  }).catch(() => undefined);
  const { partnerId } = readMetadata(paymentIntent);
  if (partnerId) {
    await createNotificationUseCase({
      recipientUid: partnerId,
      type: 'sale_ticket',
      params: { count: tickets.length },
      link: { screen: 'partner' },
      dedupeKey: `sale_ticket_${order.id}`,
    }).catch(() => undefined);
  }
}

async function handleRefundUpdate(refund: Record<string, unknown>, refundId: string) {
  const providerStatus = String(refund.status || '');
  const providerRefundId = String(refund.id || '');
  if (providerStatus === 'succeeded') {
    await applyTicketRefundToPayoutApplicationUseCase(
      await finalizeTicketRefundStatusUseCase(refundId, 'approved', providerRefundId)
    );
  } else if (providerStatus === 'failed' || providerStatus === 'canceled') {
    await finalizeTicketRefundStatusUseCase(refundId, 'failed', providerRefundId);
  }
  // 'pending' e 'requires_action' permanecem como pending_provider até o próximo refund.updated.
}

/** Trata os eventos do Stripe de ingressos. Devolve false quando o evento não é de ingresso. */
export async function reconcileTicketOrderWebhookApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<boolean> {
  const obj = event.dataObject || {};
  const metadata = readMetadata(obj);

  if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
    if (metadata.referenceType !== 'ticket_order' || !metadata.referenceId) return false;
    if (event.type === 'payment_intent.succeeded') {
      await handlePaymentSucceeded(obj, metadata.referenceId);
    } else {
      await updatePaymentTransactionStatusUseCase(String(obj.id || ''), 'failed');
      await markTicketOrderPaymentFailedUseCase(metadata.referenceId);
    }
    return true;
  }

  if (event.type === 'refund.updated' || event.type === 'refund.created') {
    if (metadata.referenceType === LATE_REFUND) {
      if (obj.status === 'failed' || obj.status === 'canceled') {
        // TODO: avisar a equipe quando houver destinatário da operação (débito B13).
        console.error({ domain: 'payment', operation: 'ticketLateRefund' }, 'falhou', {
          orderId: metadata.orderId,
          providerStatus: obj.status,
        });
      }
      return true;
    }
    if (!metadata.refundId) return false;
    await handleRefundUpdate(obj, metadata.refundId);
    return true;
  }

  if (event.type === 'charge.dispute.created') {
    const paymentIntentId = String(obj.payment_intent || '');
    // O objeto Dispute não traz a metadata do pagamento; a referência vem da transação gravada (B126).
    const reference = paymentIntentId ? await getPaymentReferenceUseCase(paymentIntentId) : null;
    if (reference?.referenceType !== 'ticket_order') return false;
    await updatePaymentTransactionStatusUseCase(paymentIntentId, 'disputed');
    await markTicketOrderDisputedUseCase(reference.referenceId);
    return true;
  }

  return false;
}
