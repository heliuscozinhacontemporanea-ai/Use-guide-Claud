import { cancelBookingForCanceledSlotUseCase } from '../../../domain/bookings';
import { processProviderRefundUseCase } from '../../../domain/payment';

/**
 * Reserva de um horário cancelado pelo parceiro: sai da agenda e, se foi paga, volta tudo ao comprador
 * (AGENTS.md §8.7). Repetir só refaz o que falhou. Devolve se houve pedido de reembolso.
 */
export async function refundCanceledSlotBookingApplicationUseCase(
  bookingId: string,
  actorUid: string
): Promise<boolean> {
  const canceled = await cancelBookingForCanceledSlotUseCase(bookingId, actorUid);
  const refundAmountMinor = canceled.cancellation?.refundAmountMinor ?? 0;
  if (refundAmountMinor <= 0 || !canceled.paymentIntentId) return false;
  await processProviderRefundUseCase({
    paymentIntentId: canceled.paymentIntentId,
    amountMinor: refundAmountMinor,
    idempotencyKey: `refund_slot_${canceled.id}`,
    metadata: { referenceType: 'booking_refund', bookingId: canceled.id },
  });
  return true;
}
