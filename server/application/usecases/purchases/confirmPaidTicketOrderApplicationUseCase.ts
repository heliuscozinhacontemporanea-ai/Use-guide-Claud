import { createNotificationUseCase } from '../../../domain/notifications';
import {
  retrievePaymentIntentUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { confirmTicketOrderPaymentUseCase, TicketingDomainError } from '../../../domain/ticketing';
import { queuePurchaseConfirmedEmail } from '../emails/queuePurchaseEmail';
import { recordPaidSalePayoutApplicationUseCase } from '../payouts/recordPaidSalePayoutApplicationUseCase';
import { countPurchaseStep } from './countPurchaseStep';
import {
  type PaidPurchaseResult,
  receivedAmountMinor,
  toTicketPaymentMethod,
} from './paymentIntentFacts';

/** Sem resposta do Stripe o pedido é confirmado mesmo assim: o meio de pagamento é só informativo. */
async function paymentMethodOf(paymentIntentId: string) {
  const live = await retrievePaymentIntentUseCase(paymentIntentId).catch(() => null);
  return toTicketPaymentMethod(live?.paymentMethodType);
}

/**
 * Pedido pago no Stripe passa a pago no app, com repasse, e-mail e avisos. Quando o pedido não aceita mais o
 * pagamento, quem chama decide o que fazer com o dinheiro. Repetir não muda nada.
 */
export async function confirmPaidTicketOrderApplicationUseCase(
  paymentIntent: Record<string, unknown>,
  orderId: string
): Promise<PaidPurchaseResult> {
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
    if (code === 'LATE_PAYMENT_REJECTED') return 'late';
    if (code === 'PAYMENT_MISMATCH') return 'mismatch';
    throw error;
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
  const { partnerId } = (paymentIntent.metadata as Record<string, string> | undefined) ?? {};
  if (partnerId) {
    await createNotificationUseCase({
      recipientUid: partnerId,
      type: 'sale_ticket',
      params: { count: tickets.length },
      link: { screen: 'partner' },
      dedupeKey: `sale_ticket_${order.id}`,
    }).catch(() => undefined);
  }
  return 'confirmed';
}
