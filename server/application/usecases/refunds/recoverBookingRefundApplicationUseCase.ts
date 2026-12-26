import { buyerFeesOf } from '../../../shared/kernel/platformFees';
import { loadSupportPurchase } from '../support/supportPurchase';
import { openRefundRecovery } from './openRefundRecovery';
import type { RefundAttempt } from './refundAttempt';

/** Metadata do reembolso de reserva no Stripe: a nova tentativa repete a mesma. */
export function bookingRefundMetadata(bookingId: string) {
  return { referenceType: 'booking_refund', bookingId };
}

export async function recoverBookingRefundApplicationUseCase(
  bookingId: string,
  attempt: RefundAttempt
): Promise<void> {
  const purchase = await loadSupportPurchase({ type: 'booking', id: bookingId });
  if (purchase.type !== 'booking') return;
  const { booking } = purchase;
  await openRefundRecovery(purchase, {
    ...attempt,
    source: { kind: 'booking', id: booking.id },
    referenceType: 'booking',
    referenceId: booking.id,
    paymentIntentId: booking.paymentIntentId ?? '',
    recipientUid: booking.buyerId,
    amountMinor: booking.cancellation?.refundAmountMinor ?? booking.totalMinor,
    buyerFeesMinor: booking.cancellation?.refundFeesMinor ?? buyerFeesOf(booking),
    metadata: bookingRefundMetadata(booking.id),
  });
}
