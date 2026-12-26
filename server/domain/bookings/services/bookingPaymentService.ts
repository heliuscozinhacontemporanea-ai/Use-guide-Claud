import { BookingDomainError } from '../errors/bookingDomainError';
import type { BookingPaymentFacts, BookingsPort } from '../ports/bookingsPort';
import type { Booking } from '../types/bookingTypes';
import { restoreBookingPromo } from '../utils/bookingPromo';

/** Pagamento da reserva: qual cobrança vale para ela, a confirmação e a recusa do banco. */
export class BookingPaymentService {
  constructor(private readonly port: BookingsPort) {}

  /** Guarda na reserva o pagamento criado para ela: só esse pagamento a confirma (D52). */
  async registerPayment(bookingId: string, paymentIntentId: string): Promise<void> {
    await this.port.updateBooking(
      bookingId,
      (booking) =>
        booking.paymentIntentId === paymentIntentId ? null : { ...booking, paymentIntentId },
      { actorUid: 'system', reason: 'payment_created' }
    );
  }

  /**
   * Repetir devolve a mesma reserva; pagamento que ela não pode mais aceitar → LATE_PAYMENT_REJECTED. O que
   * veio acima do preço com a taxa de serviço é a taxa de transação da forma de pagar escolhida (D57).
   */
  async confirmPayment(
    bookingId: string,
    payment: BookingPaymentFacts & { paymentIntentId: string }
  ): Promise<Booking> {
    const booking = await this.port.getBooking(bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    if (
      booking.paymentIntentId !== payment.paymentIntentId ||
      payment.amountMinor < booking.totalMinor
    ) {
      throw new BookingDomainError(
        'PAYMENT_MISMATCH',
        'O pagamento não corresponde à reserva informada.'
      );
    }
    const confirmed = await this.port.confirmBookingAndCommitCapacity(bookingId, {
      amountMinor: payment.amountMinor,
      paymentMethod: payment.paymentMethod,
    });
    if (booking.status === 'expired') await restoreBookingPromo(confirmed);
    return confirmed;
  }

  /** A reserva continua aguardando pagamento: o comprador pode tentar de novo até expirar. */
  async markPaymentFailed(bookingId: string): Promise<void> {
    await this.port.recordBookingAudit(bookingId, 'system:webhook', 'payment_failed');
  }
}
