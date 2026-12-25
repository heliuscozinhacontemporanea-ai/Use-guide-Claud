import {
  type Booking,
  BookingDomainError,
  registerBookingPaymentUseCase,
} from '../../../domain/bookings';
import { assertListingCanSellUseCase } from '../../../domain/partners';
import { createMarketplacePaymentIntentUseCase } from '../../../domain/payment';
import { isPartnerSuspended } from '../isPartnerSuspended';
import { describePurchaseSeller } from '../purchases/describePurchaseSeller';
import { firstPaymentOpened } from '../purchases/firstPaymentOpened';
import { bookingCheckoutOf, type PurchaseCheckout } from '../purchases/purchaseCheckout';

/** Cobrança da reserva: uma só, reaproveitada em toda nova tentativa (D52). */
export async function startBookingPayment(
  booking: Booking
): Promise<{ clientSecret: string; checkout: PurchaseCheckout }> {
  const timeIsUp =
    booking.expiresAt !== null && new Date(booking.expiresAt).getTime() <= Date.now();
  if (booking.status !== 'pending_payment' || timeIsUp) {
    throw new BookingDomainError(
      'PAYMENT_WINDOW_CLOSED',
      'O tempo para pagar terminou. Reserve de novo.'
    );
  }
  if (await isPartnerSuspended(booking.sellerPartnerId)) {
    throw new BookingDomainError(
      'PARTNER_SUSPENDED',
      'Este parceiro não está aceitando reservas no momento.'
    );
  }
  // Rechecado na compra: a verificação pode ter sido revista depois de a oferta ser publicada.
  const { accountKey } = await assertListingCanSellUseCase(booking.guideItemId);
  const { clientSecret, paymentIntentId } = await createMarketplacePaymentIntentUseCase({
    referenceType: 'booking',
    referenceId: booking.id,
    orderReference: booking.code,
    buyerId: booking.buyerId,
    sellerPartnerId: booking.sellerPartnerId,
    sellerAccountKey: accountKey,
    description: `Use Guide — ${booking.offerSnapshot.title}`,
    serviceStartsAt: booking.offerSnapshot.startsAt,
    totalMinor: booking.totalMinor,
    platformFeeMinor: booking.platformFeeMinor,
    payBy: booking.expiresAt ?? undefined,
    idempotencyKey: `pi_booking_${booking.id}`,
  });
  await registerBookingPaymentUseCase(booking.id, paymentIntentId);
  if (!booking.paymentIntentId) {
    await firstPaymentOpened({
      type: 'booking',
      id: booking.id,
      listingId: booking.guideItemId,
      buyerId: booking.buyerId,
      expiresAt: booking.expiresAt,
      title: booking.offerSnapshot.title,
      timeZone: booking.offerSnapshot.timeZone,
      city: booking.offerSnapshot.city,
    });
  }
  const seller = await describePurchaseSeller(
    accountKey,
    booking.offerSnapshot.businessName ?? booking.offerSnapshot.title
  );
  return { clientSecret, checkout: bookingCheckoutOf(booking, seller) };
}
