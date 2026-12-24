import {
  type BookingActor,
  BookingDomainError,
  cancelPendingBookingUseCase,
  getBookingForActorUseCase,
} from '../../../domain/bookings';
import { cancelPaymentIntentUseCase } from '../../../domain/payment';

/**
 * Quem comprava voltou do pagamento e mudou a escolha: a vaga volta para a venda na hora (B137). A
 * cobrança cai primeiro, para ninguém pagar uma reserva que já não existe.
 */
export async function releaseBookingByBuyerApplicationUseCase(
  actor: BookingActor,
  bookingId: string
): Promise<void> {
  const { booking } = await getBookingForActorUseCase(actor, bookingId);
  if (booking.buyerId !== actor.uid) {
    throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
  }
  // Vencida ou já solta: não há vaga a devolver.
  if (booking.status === 'expired' || booking.status === 'canceled') return;
  const stillOpen =
    booking.status === 'pending_payment' &&
    (!booking.paymentIntentId || (await cancelPaymentIntentUseCase(booking.paymentIntentId)));
  if (!stillOpen) {
    throw new BookingDomainError(
      'PAYMENT_ALREADY_STARTED',
      'O pagamento da reserva anterior já foi feito ou está em análise no banco.'
    );
  }
  await cancelPendingBookingUseCase(bookingId, 'buyer_changed_choice');
}
