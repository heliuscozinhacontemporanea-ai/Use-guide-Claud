import { getBookingUseCase, markBookingPaymentFailedUseCase } from '../../../domain/bookings';
import {
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../../domain/payment';
import { REFUND_WEBHOOK_EVENTS } from '../purchases/paymentIntentFacts';
import { reconcileLateRefund } from '../purchases/reconcileLateRefund';
import { returnUnacceptedPaymentApplicationUseCase } from '../purchases/returnUnacceptedPaymentApplicationUseCase';
import { closeRefundRecoveryApplicationUseCase } from '../refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from '../refunds/completeRefundApplicationUseCase';
import { recoverBookingRefundApplicationUseCase } from '../refunds/recoverBookingRefundApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from '../refunds/refundAttempt';
import { confirmPaidBookingApplicationUseCase } from './confirmPaidBookingApplicationUseCase';

function readMetadata(obj: Record<string, unknown>): Record<string, string> {
  return (obj.metadata as Record<string, string> | undefined) ?? {};
}

/** Pagamento que a reserva não pode mais aceitar, ou que não era dela: devolve tudo (D52). */
async function returnPayment(
  bookingId: string,
  paymentIntent: Record<string, unknown>,
  reason: 'late' | 'mismatch'
): Promise<void> {
  const paymentIntentId = String(paymentIntent.id || '');
  if (reason === 'mismatch') {
    console.error({ domain: 'payment', operation: 'reconcileBookingWebhook' }, 'divergente', {
      bookingId,
      paymentIntentId,
    });
  }
  // O dinheiro volta mesmo que a reserva não possa ser lida: só o aviso depende dela.
  const booking = await getBookingUseCase(bookingId).catch(() => null);
  await returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    purchase: { type: 'booking', id: bookingId },
    reason,
    buyer: booking && { uid: booking.buyerId, title: booking.offerSnapshot.title },
    amountMinor: Number(paymentIntent.amount_received ?? 0),
  });
}

async function handlePaymentSucceeded(
  paymentIntent: Record<string, unknown>,
  bookingId: string
): Promise<void> {
  const result = await confirmPaidBookingApplicationUseCase(paymentIntent, bookingId);
  if (result === 'confirmed') return;
  await returnPayment(bookingId, paymentIntent, result === 'late' ? 'late' : 'mismatch');
}

async function handleRefundUpdate(
  bookingId: string,
  refund: Record<string, unknown>
): Promise<void> {
  const source = { kind: 'booking', id: bookingId } as const;
  const outcome = refundOutcomeOf(refund);
  if (outcome === 'failed') {
    await recoverBookingRefundApplicationUseCase(bookingId, refundAttemptOf(refund));
  } else if (outcome === 'succeeded') {
    const reference = String(refund.id || '');
    await completeRefundApplicationUseCase(source, {
      reference,
      amountMinor: typeof refund.amount === 'number' ? refund.amount : 0,
    });
    await closeRefundRecoveryApplicationUseCase(source, reference);
  }
}

/** Trata os eventos do Stripe de reservas. Devolve false quando o evento não é de reserva. */
export async function reconcileBookingWebhookApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<boolean> {
  const obj = event.dataObject || {};
  const metadata = readMetadata(obj);

  if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
    if (metadata.referenceType !== 'booking' || !metadata.referenceId) return false;
    const paymentIntentId = String(obj.id || '');
    if (event.type === 'payment_intent.succeeded') {
      await handlePaymentSucceeded(obj, metadata.referenceId);
    } else {
      await updatePaymentTransactionStatusUseCase(paymentIntentId, 'failed');
      await markBookingPaymentFailedUseCase(metadata.referenceId);
    }
    return true;
  }

  if (REFUND_WEBHOOK_EVENTS.has(event.type)) {
    if (!metadata.bookingId) return false;
    if (metadata.referenceType === 'booking_late_refund') {
      await reconcileLateRefund({ type: 'booking', id: metadata.bookingId }, obj);
      return true;
    }
    if (metadata.referenceType !== 'booking_refund') return false;
    await handleRefundUpdate(metadata.bookingId, obj);
    return true;
  }

  return false;
}
