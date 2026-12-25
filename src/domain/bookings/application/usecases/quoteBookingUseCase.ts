import { bookingsApi } from '../../factory';
import type { BookingQuotePayload } from '../../types/bookings';

/** Preço da escolha com o cupom conferido, antes de reservar; quem calcula é o servidor (D56). */
export function quoteBookingUseCase(payload: BookingQuotePayload) {
  return bookingsApi.quoteBooking(payload);
}
