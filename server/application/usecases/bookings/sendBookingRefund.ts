import type { Booking } from '../../../domain/bookings';
import { processProviderRefundUseCase } from '../../../domain/payment';
import {
  bookingRefundMetadata,
  recoverBookingRefundApplicationUseCase,
} from '../refunds/recoverBookingRefundApplicationUseCase';
import { REFUND_NOT_CREATED } from '../refunds/refundAttempt';
import { refundRecoveryStarted } from '../refunds/refundRecoveryStarted';

/**
 * Reembolso de uma reserva já cancelada. Sem resposta do Stripe, a reserva continua cancelada e a equipe
 * termina a devolução (D56); a recusa do banco chega pelo webhook. Devolve se havia valor a devolver.
 */
export async function sendBookingRefund(
  booking: Booking,
  amountMinor: number,
  idempotencyKey: string
): Promise<boolean> {
  if (amountMinor <= 0 || !booking.paymentIntentId) return false;
  if (await refundRecoveryStarted({ kind: 'booking', id: booking.id })) return true;
  try {
    await processProviderRefundUseCase({
      paymentIntentId: booking.paymentIntentId,
      amountMinor,
      idempotencyKey,
      metadata: bookingRefundMetadata(booking.id),
    });
  } catch (error) {
    console.error({ domain: 'bookings', operation: 'refund.request' }, 'reembolso não pedido', {
      bookingId: booking.id,
      error: error instanceof Error ? error.name : 'unknown',
    });
    await recoverBookingRefundApplicationUseCase(booking.id, REFUND_NOT_CREATED);
  }
  return true;
}
