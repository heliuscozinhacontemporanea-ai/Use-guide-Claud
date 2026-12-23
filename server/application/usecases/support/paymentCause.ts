import type { CaseCause } from '../../../domain/casework';
import { listOrderRefundsUseCase } from '../../../domain/ticketing';
import { getBookingPaymentStatusApplicationUseCase } from '../purchases/getBookingPaymentStatusApplicationUseCase';
import { getTicketOrderPaymentStatusApplicationUseCase } from '../purchases/getTicketOrderPaymentStatusApplicationUseCase';
import type { SupportPurchase } from './supportPurchase';
import { cause } from './ticketCause';

/** C2 — a mesma situação que a tela do pagamento mostra (D52); o Stripe é consultado só se preciso. */
export async function causeOfPayment(purchase: SupportPurchase): Promise<CaseCause> {
  const reader = { uid: purchase.buyerUid, admin: false };
  const { outcome } =
    purchase.type === 'ticket_order'
      ? await getTicketOrderPaymentStatusApplicationUseCase(reader, purchase.order.id)
      : await getBookingPaymentStatusApplicationUseCase(reader, purchase.booking.id);
  const amountMinor = purchase.totalMinor;
  if (outcome === 'confirming') return cause('payment_confirming', { amountMinor });
  if (outcome === 'declined') return cause('payment_declined', { amountMinor });
  if (outcome === 'expired') return cause('payment_expired', { amountMinor });
  if (outcome === 'late_refund') return cause('payment_late_refund', { amountMinor });
  if (outcome === 'closed') return causeOfRefund(purchase);
  return cause('payment_confirmed', {
    amountMinor,
    date: purchase.type === 'ticket_order' ? purchase.order.paidAt : purchase.booking.createdAt,
  });
}

/** C5 — quando, quanto e em que pé está o último reembolso da compra. */
export async function causeOfRefund(purchase: SupportPurchase): Promise<CaseCause> {
  if (purchase.type === 'booking') {
    const { booking } = purchase;
    const amountMinor = booking.cancellation?.refundAmountMinor ?? 0;
    const facts = { amountMinor, date: booking.cancellation?.at };
    if (booking.status === 'refunded') return cause('refund_done', facts);
    if (booking.status !== 'canceled') return cause('refund_none');
    return amountMinor > 0 ? cause('refund_pending', facts) : cause('purchase_canceled', facts);
  }
  const [refund] = await listOrderRefundsUseCase(purchase.order.id);
  if (!refund) {
    return purchase.order.status === 'canceled' ? cause('purchase_canceled') : cause('refund_none');
  }
  const facts = { amountMinor: refund.amountMinor, date: refund.completedAt ?? refund.createdAt };
  if (refund.status === 'approved') return cause('refund_done', facts);
  if (refund.status === 'failed') return cause('refund_failed', facts);
  return cause('refund_pending', facts);
}
