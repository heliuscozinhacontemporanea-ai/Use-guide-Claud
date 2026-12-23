import { getBookingPaymentService } from '../factory';
import type { Booking } from '../types/bookingTypes';

/**
 * Chamado só pelo webhook (fonte da verdade). Recusas: PAYMENT_MISMATCH (outro pagamento ou outro valor)
 * e LATE_PAYMENT_REJECTED (não dá mais para confirmar); quem chama devolve o dinheiro.
 */
export function confirmBookingPaymentUseCase(
  bookingId: string,
  payment: { paymentIntentId: string; amountMinor: number }
): Promise<Booking> {
  return getBookingPaymentService().confirmPayment(bookingId, payment);
}
