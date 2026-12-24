import { cancelBookingForCanceledSlotUseCase } from '../../../domain/bookings';
import { sendBookingRefund } from './sendBookingRefund';

/**
 * Reserva de um horário cancelado pelo parceiro: sai da agenda e, se foi paga, volta tudo ao comprador
 * (AGENTS.md §8.7). Repetir só refaz o que falhou. Devolve se houve pedido de reembolso.
 */
export async function refundCanceledSlotBookingApplicationUseCase(
  bookingId: string,
  actorUid: string
): Promise<boolean> {
  const canceled = await cancelBookingForCanceledSlotUseCase(bookingId, actorUid);
  return sendBookingRefund(
    canceled,
    canceled.cancellation?.refundAmountMinor ?? 0,
    `refund_slot_${canceled.id}`
  );
}
