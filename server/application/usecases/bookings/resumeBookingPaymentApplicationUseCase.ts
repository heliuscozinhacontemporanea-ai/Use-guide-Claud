import {
  type BookingActor,
  BookingDomainError,
  getBookingForActorUseCase,
} from '../../../domain/bookings';
import type { CreateBookingResult } from './createBookingApplicationUseCase';
import { startBookingPayment } from './startBookingPayment';

/** "Tentar de novo" depois de uma recusa: a mesma reserva e a mesma cobrança, até o prazo acabar. */
export async function resumeBookingPaymentApplicationUseCase(
  actor: BookingActor,
  bookingId: string
): Promise<CreateBookingResult> {
  const { booking } = await getBookingForActorUseCase(actor, bookingId);
  if (booking.buyerId !== actor.uid) {
    throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
  }
  const { clientSecret, checkout } = await startBookingPayment(booking);
  return {
    bookingId: booking.id,
    status: booking.status,
    clientSecret,
    totalMinor: booking.totalMinor,
    expiresAt: booking.expiresAt,
    checkout,
  };
}
