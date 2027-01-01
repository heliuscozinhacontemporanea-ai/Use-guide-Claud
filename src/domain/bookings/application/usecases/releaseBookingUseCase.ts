import { bookingsApi } from '../../factory';

/** Devolve para a venda a vaga de uma reserva ainda não paga que a pessoa trocou por outra. */
export function releaseBookingUseCase(bookingId: string) {
  return bookingsApi.releaseBooking(bookingId);
}
