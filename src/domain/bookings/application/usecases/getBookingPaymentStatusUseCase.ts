import { bookingsApi } from '../../factory';

/** Em que ponto está o pagamento da reserva, decidido pelo servidor (D52). */
export function getBookingPaymentStatusUseCase(bookingId: string) {
  return bookingsApi.getPaymentStatus(bookingId);
}
