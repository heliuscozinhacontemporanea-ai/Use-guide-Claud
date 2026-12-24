import { createNotificationUseCase } from '../../domain/notifications';
import {
  retrievePaymentIntentUseCase,
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  finalizeTicketRefundStatusUseCase,
  getTicketOrderUseCase,
  markTicketOrderPaymentFailedUseCase,
  TicketingDomainError,
} from '../../domain/ticketing';
import { queuePurchaseConfirmedEmail } from './emails/queuePurchaseEmail';
import { recordPaidSalePayoutApplicationUseCase } from './payouts/recordPaidSalePayoutApplicationUseCase';
import { countPurchaseStep } from './purchases/countPurchaseStep';
import {
  REFUND_WEBHOOK_EVENTS,
  receivedAmountMinor,
  toTicketPaymentMethod,
} from './purchases/paymentIntentFacts';
import { reconcileLateRefund } from './purchases/reconcileLateRefund';
import { returnUnacceptedPaymentApplicationUseCase } from './purchases/returnUnacceptedPaymentApplicationUseCase';
import { closeRefundRecoveryApplicationUseCase } from './refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from './refunds/completeRefundApplicationUseCase';
import { recoverTicketRefundApplicationUseCase } from './refunds/recoverTicketRefundApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from './refunds/refundAttempt';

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
  const purchase = { type: 'ticket_order', id: orderId } as const;
  if (!late) {
    console.error({ domain: 'payment', operation: 'reconcileTicketOrderWebhook' }, 'divergente', {
      orderId,
      paymentIntentId,
    });
    return returnUnacceptedPaymentApplicationUseCase({ paymentIntentId, purchase });
  }
  const { order } = await getTicketOrderUseCase(WEBHOOK_ACTOR, orderId);
  return returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    purchase,
    notice: {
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
    serviceStartsAt: order.eventSnapshot?.startsAt || '',
    serviceEndsAt: order.eventSnapshot?.endsAt || order.eventSnapshot?.startsAt || '',
    timeZone: order.eventSnapshot?.timeZone ?? null,
    units: order.ticketCount,
    title: order.eventSnapshot?.title,
  });

  await queuePurchaseConfirmedEmail({ type: 'ticket_order', id: order.id }, order.buyerId);
  await countPurchaseStep(
    { type: 'ticket_order', id: order.id, listingId: order.eventListingId },
    'purchase_paid'
  );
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
  const reference = String(refund.id || '');
  const outcome = refundOutcomeOf(refund);
  if (outcome === 'failed') {
    await recoverTicketRefundApplicationUseCase(
      await finalizeTicketRefundStatusUseCase(refundId, 'failed', reference),
      refundAttemptOf(refund)
    );
  } else if (outcome === 'succeeded') {
    const source = { kind: 'ticket', id: refundId } as const;
    await completeRefundApplicationUseCase(source, { reference, amountMinor: 0 });
    await closeRefundRecoveryApplicationUseCase(source, reference);
  }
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

  if (REFUND_WEBHOOK_EVENTS.has(event.type)) {
    if (metadata.referenceType === 'ticket_late_refund' && metadata.orderId) {
      await reconcileLateRefund({ type: 'ticket_order', id: metadata.orderId }, obj);
      return true;
    }
    if (!metadata.refundId) return false;
    await handleRefundUpdate(obj, metadata.refundId);
    return true;
  }

  return false;
}
