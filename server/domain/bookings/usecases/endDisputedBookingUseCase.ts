import { getBookingService } from '../factory';

export function endDisputedBookingUseCase(bookingId: string): Promise<void> {
  return getBookingService().endDisputedBooking(bookingId);
}
