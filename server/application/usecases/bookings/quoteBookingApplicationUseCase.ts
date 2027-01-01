import {
  type BookingActor,
  type BookingQuote,
  type BookingSelection,
  quoteBookingUseCase,
} from '../../../domain/bookings';
import { loadBookingFeeConfig } from './loadBookingFeeConfig';

/** Cupom conferido na hora: quanto custa a escolha, sem reservar (D56). */
export function quoteBookingApplicationUseCase(
  actor: BookingActor,
  input: BookingSelection
): Promise<BookingQuote> {
  return quoteBookingUseCase(actor, input, loadBookingFeeConfig());
}
