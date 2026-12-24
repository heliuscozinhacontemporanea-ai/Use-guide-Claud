import { type BookingActor, requestCancellationByBuyerUseCase } from '../../../domain/bookings';
import { queuePurchaseCanceledEmail } from '../emails/queuePurchaseEmail';
import { releaseServiceProofHold } from './releaseServiceProofHold';
import { sendBookingRefund } from './sendBookingRefund';

/**
 * Cancela pela política exibida antes da compra. O reembolso usa chave idempotente, então repetir a
 * chamada depois de uma falha no Stripe não devolve duas vezes. A reserva vira `refunded` no webhook.
 */
export async function cancelBookingByBuyerApplicationUseCase(
  actor: BookingActor,
  bookingId: string,
  reason: string
): Promise<{ status: string; refundPercent: number; refundAmountMinor: number }> {
  const result = await requestCancellationByBuyerUseCase(actor, bookingId, reason);
  await sendBookingRefund(result.booking, result.refundAmountMinor, `refund_booking_${bookingId}`);
  // Cancelada, não há serviço a provar: a parte que fica com o proprietário pela política segue (D20).
  await releaseServiceProofHold(bookingId);
  await queuePurchaseCanceledEmail({ type: 'booking', id: bookingId }, result.booking.buyerId);
  return {
    status: result.booking.status,
    refundPercent: result.refundPercent,
    refundAmountMinor: result.refundAmountMinor,
  };
}
