import { cancelBookingForCanceledSlotUseCase } from '../../../domain/bookings';
import { queuePurchaseCanceledEmail } from '../emails/queuePurchaseEmail';
import { sendBookingRefund } from './sendBookingRefund';

/**
 * Reserva de um horário cancelado pelo parceiro: sai da agenda e, se foi paga, volta tudo ao comprador, que
 * recebe o e-mail (AGENTS.md §8.7). Repetir só refaz o que falhou. Devolve o valor pedido de volta.
 */
export async function refundCanceledSlotBookingApplicationUseCase(
  bookingId: string,
  actorUid: string
): Promise<number> {
  const canceled = await cancelBookingForCanceledSlotUseCase(bookingId, actorUid);
  const refundMinor = canceled.cancellation?.refundAmountMinor ?? 0;
  const refunded = await sendBookingRefund(canceled, refundMinor, `refund_slot_${canceled.id}`);
  if (!refunded) return 0;
  await queuePurchaseCanceledEmail({ type: 'booking', id: canceled.id }, canceled.buyerId, {
    dateCanceled: true,
  });
  return refundMinor;
}
