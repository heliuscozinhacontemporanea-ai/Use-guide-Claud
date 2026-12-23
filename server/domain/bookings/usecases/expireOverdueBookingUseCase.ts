import { getBookingService } from '../factory';
import type { Booking } from '../types/bookingTypes';

export function expireOverdueBookingUseCase(bookingId: string): Promise<Booking | null> {
  return getBookingService().expireOverdueBooking(bookingId);
}
