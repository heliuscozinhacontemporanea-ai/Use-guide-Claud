import { placeTimeOf } from '../../../shared/kernel/timeZones';
import {
  BookingDomainError,
  bookingServiceEndsAt,
  confirmBookingPaymentUseCase,
  getBookingUseCase,
  markBookingDisputedUseCase,
  markBookingPaymentFailedUseCase,
  markBookingRefundedUseCase,
  requiresServiceProof,
} from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import {
  applyPayoutRefundUseCase,
  getPaymentReferenceUseCase,
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../../domain/payment';
import { recordPaidSalePayoutApplicationUseCase } from '../payouts/recordPaidSalePayoutApplicationUseCase';
import { receivedAmountMinor } from '../purchases/paymentIntentFacts';
import { returnUnacceptedPaymentApplicationUseCase } from '../purchases/returnUnacceptedPaymentApplicationUseCase';

function readMetadata(obj: Record<string, unknown>): Record<string, string> {
  return (obj.metadata as Record<string, string> | undefined) ?? {};
}

/** Pagamento que a reserva não pode mais aceitar, ou que não era dela: devolve tudo (D52). */
async function returnPayment(
  bookingId: string,
  paymentIntentId: string,
  late: boolean
): Promise<void> {
  const metadata = { referenceType: 'booking_refund', bookingId };
  if (!late) {
    console.error({ domain: 'payment', operation: 'reconcileBookingWebhook' }, 'divergente', {
      bookingId,
      paymentIntentId,
    });
    return returnUnacceptedPaymentApplicationUseCase({ paymentIntentId, metadata });
  }
  const booking = await getBookingUseCase(bookingId);
  return returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    metadata,
    ...(booking
      ? {
          notice: {
            purchaseId: booking.id,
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
      serviceEndsAt: bookingServiceEndsAt(booking),
      // D20: o repasse espera a prova de que o serviço aconteceu (check-in ou "sim" do comprador).
      ...(requiresServiceProof(booking.kind) ? { holdReasons: ['service_proof' as const] } : {}),
    });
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
  const providerStatus = String(refund.status || '');
  if (providerStatus === 'succeeded') {
    // Reserva sem taxa de serviço: o reembolso todo sai do valor do proprietário (D14).
    await applyPayoutRefundUseCase({
      referenceType: 'booking',
      referenceId: bookingId,
      refundKey: String(refund.id || ''),
      amountMinor: typeof refund.amount === 'number' ? refund.amount : 0,
      serviceFeeMinor: 0,
    });
    const booking = await getBookingUseCase(bookingId);
    // Só a reserva cancelada vira "reembolsada"; o reembolso de pagamento tardio não muda o status.
    if (booking?.status === 'canceled') {
      await markBookingRefundedUseCase(bookingId);
    }
    return;
  }
  if (providerStatus === 'failed' || providerStatus === 'canceled') {
    // TODO: notificar admin quando notifications tiver destinatário admin (débito B13).
    console.error({ domain: 'bookings', operation: 'refund.webhook' }, 'reembolso não concluído', {
      bookingId,
      providerStatus,
    });
  }
  // 'pending' e 'requires_action' não são reembolso aprovado (AGENTS.md §8.6 item 6).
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

  if (event.type === 'refund.updated' || event.type === 'refund.created') {
    if (metadata.referenceType !== 'booking_refund' || !metadata.bookingId) return false;
    await handleRefundUpdate(metadata.bookingId, obj);
    return true;
  }

  if (event.type === 'charge.dispute.created') {
    const paymentIntentId = String(obj.payment_intent || '');
    // O objeto Dispute não traz a metadata do pagamento; a referência vem da transação gravada.
    const reference = paymentIntentId ? await getPaymentReferenceUseCase(paymentIntentId) : null;
    if (reference?.referenceType !== 'booking') return false;
    await updatePaymentTransactionStatusUseCase(paymentIntentId, 'disputed');
    await markBookingDisputedUseCase(reference.referenceId).catch((error: unknown) => {
      if (!(error instanceof BookingDomainError)) throw error;
    });
    return true;
  }

  return false;
}
