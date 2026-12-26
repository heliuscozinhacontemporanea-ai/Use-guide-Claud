import type { PayPurchaseInput } from '../../../../shared/utils/purchaseCheckout';
import { bookingsApi } from '../../factory';

/** Paga a reserva pela forma escolhida (D57); quem confirma é o webhook (AGENTS.md §8.4). */
export function payBookingUseCase(bookingId: string, input: PayPurchaseInput) {
  return bookingsApi.payBooking(bookingId, input);
}
