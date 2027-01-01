import { getBookingService } from '../factory';
import type { Booking } from '../types/bookingTypes';

export async function restoreDisputedBookingUseCase(
  bookingId: string
): Promise<{ booking: Booking; slotCanceledBy: 'partner' | 'admin' | null }> {
  return getBookingService().restoreDisputedBooking(bookingId);
}
