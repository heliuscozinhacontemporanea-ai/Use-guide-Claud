import {
  type Booking,
  type BookingActor,
  bookingServiceEndsAt,
  rescheduleSlotByPartnerUseCase,
} from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import { reschedulePayoutUseCase } from '../../../domain/payment';
import { placeTimeOf } from '../../../shared/kernel/timeZones';
import { queuePurchaseRescheduledEmail } from '../emails/queuePurchaseEmail';

async function tellBuyer({ id, buyerId, offerSnapshot }: Booking): Promise<void> {
  const { title, startsAt } = offerSnapshot;
  await createNotificationUseCase({
    recipientUid: buyerId,
    type: 'booking_rescheduled',
    params: { offer: title, startsAt, ...placeTimeOf(offerSnapshot) },
    link: { screen: 'bookings' },
    dedupeKey: `booking_rescheduled_${id}_${startsAt}`,
  }).catch(() => undefined);
  await queuePurchaseRescheduledEmail({ type: 'booking', id }, buyerId, startsAt);
}

/**
 * Horário remarcado pelo parceiro (D16, 4A): as reservas valem na nova data e o repasse acompanha a nova
 * data. Sem multa; o comprador recebe o aviso no app e por e-mail e tem 7 dias para cancelar com reembolso
 * integral (B13).
 */
export async function rescheduleSlotByPartnerApplicationUseCase(
  actor: BookingActor,
  offerId: string,
  slotId: string,
  change: { startsAt: string; endsAt?: string; reason: string }
): Promise<{ rescheduledBookings: number }> {
  const moved = await rescheduleSlotByPartnerUseCase(actor, offerId, slotId, change);
  for (const booking of moved) {
    // A contestada também: ganha a contestação, o repasse dela já está na data nova (B136).
    if (booking.status === 'pending_payment') continue;
    await reschedulePayoutUseCase('booking', booking.id, {
      startsAt: booking.offerSnapshot.startsAt,
      endsAt: bookingServiceEndsAt(booking),
    });
    await tellBuyer(booking);
  }
  return { rescheduledBookings: moved.length };
}
