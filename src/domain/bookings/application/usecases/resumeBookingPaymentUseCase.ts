import { bookingsApi } from '../../factory';

/** Pagar uma reserva que já existe, com a mesma cobrança (D52, regra 6). */
export function resumeBookingPaymentUseCase(bookingId: string) {
  return bookingsApi.resumePayment(bookingId);
}
