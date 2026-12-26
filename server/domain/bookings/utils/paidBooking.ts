import type { BookingPaymentFacts } from '../ports/bookingsPort';
import type { Booking } from '../types/bookingTypes';

/** Valores finais da reserva paga: o que veio acima do total sem forma de pagar é a taxa de transação. */
export function withPaymentFacts(booking: Booking, payment: BookingPaymentFacts): Booking {
  return {
    ...booking,
    paymentFeeMinor: Math.max(0, payment.amountMinor - booking.totalMinor),
    totalMinor: payment.amountMinor,
    ...(payment.paymentMethod ? { paymentMethod: payment.paymentMethod } : {}),
  };
}
