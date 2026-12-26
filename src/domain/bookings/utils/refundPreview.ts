import { type BuyerRefund, calculateBuyerRefund } from '../../../shared/utils/cancellationPolicy';
import type { BookingSummary } from '../types/bookings';

/** As taxas de serviço e de transação que o comprador pagou nesta reserva. */
export const bookingFeesMinor = (
  booking: Pick<BookingSummary, 'serviceFeeMinor' | 'paymentFeeMinor'>
) => booking.serviceFeeMinor + booking.paymentFeeMinor;

/**
 * Mesma regra do backend (arrependimento, reagendamento e política gravada na compra), só para mostrar o valor antes de
 * cancelar. Quem decide o reembolso é o backend.
 */
export function previewRefund(
  booking: Pick<
    BookingSummary,
    | 'kind'
    | 'offer'
    | 'totalMinor'
    | 'serviceFeeMinor'
    | 'paymentFeeMinor'
    | 'createdAt'
    | 'rescheduledAt'
  >,
  now: Date
): BuyerRefund {
  const feesMinor = bookingFeesMinor(booking);
  return calculateBuyerRefund({
    family: booking.kind === 'transfer' ? 'transfer' : 'booking',
    policy: booking.offer.cancellationPolicy,
    purchasedAt: booking.createdAt,
    startsAt: booking.offer.startsAt,
    now,
    paidMinor: booking.totalMinor - feesMinor,
    feesMinor,
    rescheduledAt: booking.rescheduledAt ?? undefined,
  });
}
