import {
  type BookingActor,
  BookingDomainError,
  type BookingStatus,
  getBookingForActorUseCase,
} from '../../../domain/bookings';
import type { PurchasePaymentStatus } from './purchasePaymentStatus';
import { skipReminderOnScreen } from './purchaseReminder';
import { type PurchasePaymentState, resolvePaymentOutcome } from './resolvePaymentOutcome';

const PHASE: Record<BookingStatus, PurchasePaymentState['phase']> = {
  pending_payment: 'open',
  confirmed: 'paid',
  completed: 'paid',
  no_show: 'paid',
  expired: 'expired',
  canceled: 'closed',
  refunded: 'closed',
  disputed: 'closed',
};

/** Em que ponto está o pagamento da reserva, só para quem comprou (D52). */
export async function getBookingPaymentStatusApplicationUseCase(
  actor: BookingActor,
  bookingId: string
): Promise<PurchasePaymentStatus> {
  const { booking } = await getBookingForActorUseCase(actor, bookingId);
  if (booking.buyerId !== actor.uid) {
    throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
  }
  if (booking.status === 'pending_payment') {
    await skipReminderOnScreen({ type: 'booking', id: booking.id }, booking.expiresAt);
  }
  return {
    id: booking.id,
    code: booking.code,
    outcome: await resolvePaymentOutcome({
      phase: PHASE[booking.status],
      expiresAt: booking.expiresAt,
      paymentIntentId: booking.paymentIntentId,
    }),
    itemId: booking.guideItemId,
    title: booking.offerSnapshot.title,
    totalMinor: booking.totalMinor,
    expiresAt: booking.expiresAt,
    serverNow: new Date().toISOString(),
    timeZone: booking.offerSnapshot.timeZone ?? null,
    city: booking.offerSnapshot.city ?? null,
  };
}
