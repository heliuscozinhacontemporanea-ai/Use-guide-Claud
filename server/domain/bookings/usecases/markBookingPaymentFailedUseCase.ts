import { getBookingPaymentService } from '../factory';

export function markBookingPaymentFailedUseCase(bookingId: string): Promise<void> {
  return getBookingPaymentService().markPaymentFailed(bookingId);
}
