import {
  type Booking,
  BookingDomainError,
  bookingServiceEndsAt,
  confirmBookingPaymentUseCase,
  requiresServiceProof,
} from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import { updatePaymentTransactionStatusUseCase } from '../../../domain/payment';
import { buyerFeesOf } from '../../../shared/kernel/platformFees';
import { placeTimeOf } from '../../../shared/kernel/timeZones';
import { queuePurchaseConfirmedEmail } from '../emails/queuePurchaseEmail';
import { recordPaidSalePayoutApplicationUseCase } from '../payouts/recordPaidSalePayoutApplicationUseCase';
import { countPurchaseStep } from '../purchases/countPurchaseStep';
import { type PaidPurchaseResult, receivedAmountMinor } from '../purchases/paymentIntentFacts';
import { readPurchasePaymentMethod } from '../purchases/readPurchasePaymentMethod';

/**
 * Reserva paga no Stripe passa a confirmada no app, com repasse, e-mail e avisos. Quando a reserva não
 * aceita mais o pagamento, quem chama decide o que fazer com o dinheiro. Repetir não muda nada.
 */
export async function confirmPaidBookingApplicationUseCase(
  paymentIntent: Record<string, unknown>,
  bookingId: string
): Promise<PaidPurchaseResult> {
  const paymentIntentId = String(paymentIntent.id || '');
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'succeeded');
  let booking: Booking;
  try {
    booking = await confirmBookingPaymentUseCase(bookingId, {
      paymentIntentId,
      amountMinor: receivedAmountMinor(paymentIntent),
      paymentMethod: await readPurchasePaymentMethod(paymentIntentId),
    });
  } catch (error) {
    const code = error instanceof BookingDomainError ? error.code : null;
    if (code === 'LATE_PAYMENT_REJECTED') return 'late';
    if (code === 'PAYMENT_MISMATCH') return 'mismatch';
    throw error;
  }

  await recordPaidSalePayoutApplicationUseCase(paymentIntent, {
    referenceType: 'booking',
    referenceId: booking.id,
    code: booking.code,
    grossMinor: booking.totalMinor,
    buyerFeesMinor: buyerFeesOf(booking),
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
  return 'confirmed';
}
