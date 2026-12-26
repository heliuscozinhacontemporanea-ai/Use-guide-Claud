import {
  type BuyerRefund,
  type CancellationPolicyFamily,
  calculateBuyerRefund,
} from '../../../shared/utils/cancellationPolicy';
import {
  type CancellationStep,
  cancellationStepsOf,
} from '../../../shared/utils/cancellationSteps';
import type { BookingSummary } from '../types/bookings';

/** As taxas de serviço e de transação que o comprador pagou nesta reserva. */
export const bookingFeesMinor = (
  booking: Pick<BookingSummary, 'serviceFeeMinor' | 'paymentFeeMinor'>
) => booking.serviceFeeMinor + booking.paymentFeeMinor;

type RefundableBooking = Pick<
  BookingSummary,
  | 'kind'
  | 'offer'
  | 'totalMinor'
  | 'serviceFeeMinor'
  | 'paymentFeeMinor'
  | 'createdAt'
  | 'rescheduledAt'
>;

function refundInputOf(booking: RefundableBooking, now: Date) {
  const feesMinor = bookingFeesMinor(booking);
  const family: CancellationPolicyFamily = booking.kind === 'transfer' ? 'transfer' : 'booking';
  return {
    family,
    policy: booking.offer.cancellationPolicy,
    purchasedAt: booking.createdAt,
    startsAt: booking.offer.startsAt,
    now,
    paidMinor: booking.totalMinor - feesMinor,
    feesMinor,
    rescheduledAt: booking.rescheduledAt ?? undefined,
  };
}

/**
 * Mesma regra do backend (arrependimento, reagendamento e política gravada na compra), só para mostrar o
 * valor antes de cancelar. Quem decide o reembolso é o backend.
 */
export function previewRefund(booking: RefundableBooking, now: Date): BuyerRefund {
  return calculateBuyerRefund(refundInputOf(booking, now));
}

/** O que volta em cada prazo, para a folha da compra (D57). */
export function bookingCancellationSteps(
  booking: RefundableBooking,
  now: Date
): CancellationStep[] {
  return cancellationStepsOf(refundInputOf(booking, now));
}
