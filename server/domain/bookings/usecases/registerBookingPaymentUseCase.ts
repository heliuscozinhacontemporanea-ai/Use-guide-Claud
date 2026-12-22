import { getBookingPaymentService } from '../factory';

/** Guarda na reserva o pagamento criado para ela, antes de a pessoa poder pagar. */
export function registerBookingPaymentUseCase(
  bookingId: string,
  paymentIntentId: string
): Promise<void> {
  return getBookingPaymentService().registerPayment(bookingId, paymentIntentId);
}
