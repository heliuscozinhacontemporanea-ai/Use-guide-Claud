import { getBookingService } from '../factory';
import type { Booking } from '../types/bookingTypes';

export async function restoreDisputedBookingUseCase(
  bookingId: string
): Promise<{ booking: Booking; slotCanceled: boolean }> {
  return getBookingService().restoreDisputedBooking(bookingId);
}
