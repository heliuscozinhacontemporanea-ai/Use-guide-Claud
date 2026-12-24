import {
  BookingDomainError,
  bookingServiceEndsAt,
  confirmBookingPaymentUseCase,
  getBookingUseCase,
  markBookingPaymentFailedUseCase,
  requiresServiceProof,
} from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import {
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../../domain/payment';
import { placeTimeOf } from '../../../shared/kernel/timeZones';
import { queuePurchaseConfirmedEmail } from '../emails/queuePurchaseEmail';
import { recordPaidSalePayoutApplicationUseCase } from '../payouts/recordPaidSalePayoutApplicationUseCase';
import { countPurchaseStep } from '../purchases/countPurchaseStep';
import { REFUND_WEBHOOK_EVENTS, receivedAmountMinor } from '../purchases/paymentIntentFacts';
import { reconcileLateRefund } from '../purchases/reconcileLateRefund';
import { returnUnacceptedPaymentApplicationUseCase } from '../purchases/returnUnacceptedPaymentApplicationUseCase';
import { closeRefundRecoveryApplicationUseCase } from '../refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from '../refunds/completeRefundApplicationUseCase';
import { recoverBookingRefundApplicationUseCase } from '../refunds/recoverBookingRefundApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from '../refunds/refundAttempt';

function readMetadata(obj: Record<string, unknown>): Record<string, string> {
  return (obj.metadata as Record<string, string> | undefined) ?? {};
}

/** Pagamento que a reserva não pode mais aceitar, ou que não era dela: devolve tudo (D52). */
async function returnPayment(
  bookingId: string,
  paymentIntentId: string,
  late: boolean
): Promise<void> {
  const purchase = { type: 'booking', id: bookingId } as const;
  if (!late) {
    console.error({ domain: 'payment', operation: 'reconcileBookingWebhook' }, 'divergente', {
      bookingId,
      paymentIntentId,
    });
    return returnUnacceptedPaymentApplicationUseCase({ paymentIntentId, purchase });
  }
  const booking = await getBookingUseCase(bookingId);
  return returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    purchase,
    ...(booking
      ? {
          notice: {
            buyerUid: booking.buyerId,
            title: booking.offerSnapshot.title,
            amountMinor: booking.totalMinor,
          },
        }
      : {}),
  });
}

async function handlePaymentSucceeded(
  paymentIntent: Record<string, unknown>,
  bookingId: string
): Promise<void> {
  const paymentIntentId = String(paymentIntent.id || '');
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'succeeded');
  try {
    const booking = await confirmBookingPaymentUseCase(bookingId, {
      paymentIntentId,
      amountMinor: receivedAmountMinor(paymentIntent),
    });
    await recordPaidSalePayoutApplicationUseCase(paymentIntent, {
      referenceType: 'booking',
      referenceId: booking.id,
      code: booking.code,
      grossMinor: booking.totalMinor,
      serviceFeeMinor: 0,
      platformFeeMinor: booking.platformFeeMinor,
      title: booking.offerSnapshot.title,
      serviceStartsAt: booking.offerSnapshot.startsAt,
      serviceEndsAt: bookingServiceEndsAt(booking),
      timeZone: booking.offerSnapshot.timeZone ?? null,
      units: booking.participantsCount,
      // D20: o repasse espera a prova de que o serviço aconteceu (check-in ou "sim" do comprador).
      ...(requiresServiceProof(booking.kind) ? { holdReasons: ['service_proof' as const] } : {}),
    });
    await queuePurchaseConfirmedEmail({ type: 'booking', id: booking.id }, booking.buyerId);
    await countPurchaseStep(
      { type: 'booking', id: booking.id, listingId: booking.guideItemId },
      'purchase_paid'
    );
    await createNotificationUseCase({
      recipientUid: booking.sellerPartnerId,
      type: 'sale_booking',
      params: { offer: booking.offerSnapshot.title, participants: booking.participantsCount },
      link: { screen: 'partner' },
      dedupeKey: `sale_booking_${booking.id}`,
    }).catch(() => undefined);
    await createNotificationUseCase({
      recipientUid: booking.buyerId,
      type: 'purchase_booking_paid',
      params: {
        offer: booking.offerSnapshot.title,
        startsAt: booking.offerSnapshot.startsAt,
        ...placeTimeOf(booking.offerSnapshot),
      },
      link: { screen: 'bookings' },
      dedupeKey: `purchase_booking_paid_${booking.id}`,
    }).catch(() => undefined);
  } catch (error) {
    const code = error instanceof BookingDomainError ? error.code : null;
    if (code !== 'LATE_PAYMENT_REJECTED' && code !== 'PAYMENT_MISMATCH') throw error;
    await returnPayment(bookingId, paymentIntentId, code === 'LATE_PAYMENT_REJECTED');
  }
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
