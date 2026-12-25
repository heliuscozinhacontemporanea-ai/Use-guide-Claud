import {
  type BookingActor,
  BookingDomainError,
  expireOverdueBookingUseCase,
  getBookingForActorUseCase,
} from '../../../domain/bookings';
import { notifyPurchaseExpired } from '../purchases/notifyPurchaseExpired';

/** O app avisa que o tempo da reserva acabou: a vaga volta para a venda na hora, sem esperar o job. */
export async function expireBookingApplicationUseCase(
  actor: BookingActor,
  bookingId: string
): Promise<void> {
  const { booking } = await getBookingForActorUseCase(actor, bookingId);
  if (booking.buyerId !== actor.uid) {
    throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
  }
  const expired = await expireOverdueBookingUseCase(bookingId);
  if (expired)
    await notifyPurchaseExpired({
      ...expired,
      type: 'booking',
      title: expired.offerSnapshot.title,
    });
}
