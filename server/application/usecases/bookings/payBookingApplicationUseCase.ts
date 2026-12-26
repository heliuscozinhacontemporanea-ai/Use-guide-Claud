import {
  type BookingActor,
  BookingDomainError,
  getBookingForActorUseCase,
} from '../../../domain/bookings';
import {
  type PayPurchaseInput,
  type PayPurchaseResult,
  payPurchase,
} from '../purchases/payPurchase';
import { assertBookingPayable } from './assertBookingPayable';

/** Paga uma reserva. Quem confirma a compra é o webhook (AGENTS.md §8.4). */
export async function payBookingApplicationUseCase(
  actor: BookingActor,
  bookingId: string,
  input: PayPurchaseInput,
  appUrl: string
): Promise<PayPurchaseResult> {
  const { booking } = await getBookingForActorUseCase(actor, bookingId);
  if (booking.buyerId !== actor.uid) {
    throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
  }
  if (booking.status === 'confirmed' && booking.paymentIntentId) {
    return {
      outcome: 'submitted',
      paymentIntentId: booking.paymentIntentId,
      status: 'succeeded',
      clientSecret: null,
      declineCode: null,
    };
  }
  assertBookingPayable(booking);
  return payPurchase(
    {
      paymentIntentId: booking.paymentIntentId,
      baseMinor: booking.totalMinor,
      serviceStartsAt: booking.offerSnapshot.startsAt,
      payBy: booking.expiresAt ?? undefined,
      returnUrl: `${appUrl}/checkout/result?bookingId=${encodeURIComponent(booking.id)}`,
    },
    input
  );
}
