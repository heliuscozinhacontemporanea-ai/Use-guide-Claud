import type { Refund } from '../../../domain/ticketing';
import { loadSupportPurchase } from '../support/supportPurchase';
import { openRefundRecovery } from './openRefundRecovery';
import type { RefundAttempt } from './refundAttempt';

/** Metadata do reembolso de ingresso no Stripe: a nova tentativa repete a mesma. */
export function ticketRefundMetadata(refund: Pick<Refund, 'id' | 'orderId'>) {
  return { refundId: refund.id, orderId: refund.orderId, referenceType: 'ticket_refund' };
}

export async function recoverTicketRefundApplicationUseCase(
  refund: Refund,
  attempt: RefundAttempt
): Promise<void> {
  const purchase = await loadSupportPurchase({ type: 'ticket_order', id: refund.orderId });
  if (purchase.type !== 'ticket_order') return;
  const { order } = purchase;
  await openRefundRecovery(purchase, {
    ...attempt,
    source: { kind: 'ticket', id: refund.id },
    referenceType: 'ticket_order',
    referenceId: order.id,
    paymentIntentId: order.paymentIntentId || order.paymentId || '',
    recipientUid: order.buyerId,
    amountMinor: refund.amountMinor,
    buyerFeesMinor: refund.buyerFeesMinor,
    metadata: ticketRefundMetadata(refund),
  });
}
