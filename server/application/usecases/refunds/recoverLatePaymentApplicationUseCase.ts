import { getPaymentReferenceUseCase } from '../../../domain/payment';
import { loadSupportPurchase, type SupportPurchaseRef } from '../support/supportPurchase';
import { openRefundRecovery } from './openRefundRecovery';
import type { RefundAttempt } from './refundAttempt';

/** Metadata da devolução de um pagamento que a compra não aceitou: a nova tentativa repete a mesma. */
export function latePaymentMetadata(purchase: SupportPurchaseRef): Record<string, string> {
  return purchase.type === 'booking'
    ? { referenceType: 'booking_late_refund', bookingId: purchase.id }
    : { referenceType: 'ticket_late_refund', orderId: purchase.id };
}

/** Pagamento fora do prazo que não voltou ao comprador. O dinheiro é de quem pagou, não de quem comprou. */
export async function recoverLatePaymentApplicationUseCase(
  ref: SupportPurchaseRef,
  paymentIntentId: string,
  attempt: RefundAttempt
): Promise<void> {
  const [purchase, payment] = await Promise.all([
    loadSupportPurchase(ref),
    getPaymentReferenceUseCase(paymentIntentId),
  ]);
  await openRefundRecovery(purchase, {
    ...attempt,
    source: { kind: 'late_payment', id: paymentIntentId },
    referenceType: ref.type,
    referenceId: ref.id,
    paymentIntentId,
    recipientUid: payment?.payerUid ?? purchase.buyerUid,
    amountMinor: payment?.amountMinor ?? purchase.totalMinor,
    buyerFeesMinor: 0,
    metadata: latePaymentMetadata(ref),
  });
}
