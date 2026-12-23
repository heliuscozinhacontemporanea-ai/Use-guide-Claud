import { bookingsApi } from '../../factory';

/** Devolve para a venda a vaga de uma reserva com o prazo de pagamento encerrado. */
export function expireBookingUseCase(bookingId: string) {
  return bookingsApi.expireBooking(bookingId);
}
