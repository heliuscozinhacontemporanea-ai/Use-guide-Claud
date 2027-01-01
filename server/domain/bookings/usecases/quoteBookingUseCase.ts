import type { PlatformFeeConfig } from '../../../shared/kernel/platformFees';
import { getBookingService } from '../factory';
import type { BookingQuote, BookingSelection } from '../services/bookingCreationService';
import type { BookingActor } from '../types/bookingTypes';

/** Quanto custa a escolha, com o cupom conferido (D56). Não guarda vaga nem gasta o cupom. */
export function quoteBookingUseCase(
  actor: BookingActor,
  input: BookingSelection,
  feeConfig: PlatformFeeConfig
): Promise<BookingQuote> {
  return getBookingService().quoteBooking(actor, input, feeConfig);
}
