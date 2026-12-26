import { type Booking, BookingDomainError } from '../../../domain/bookings';

/** Reserva que ainda pode ser paga: aguardando pagamento e dentro do tempo guardado. */
export function assertBookingPayable(booking: Booking): void {
  const timeIsUp =
    booking.expiresAt !== null && new Date(booking.expiresAt).getTime() <= Date.now();
  if (booking.status !== 'pending_payment' || timeIsUp) {
    throw new BookingDomainError(
      'PAYMENT_WINDOW_CLOSED',
      'O tempo para pagar terminou. Reserve de novo.'
    );
  }
}
