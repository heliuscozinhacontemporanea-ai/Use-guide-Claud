import {
  type Booking,
  type BookingActor,
  cancelSlotByPartnerUseCase,
} from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import { chargeCancellationPenaltyApplicationUseCase } from '../payouts/chargeCancellationPenaltyApplicationUseCase';
import { refundCanceledSlotBookingApplicationUseCase } from './refundCanceledSlotBookingApplicationUseCase';

async function tellBuyer({ id, buyerId, offerSnapshot }: Booking, amountMinor: number) {
  await createNotificationUseCase({
    recipientUid: buyerId,
    type: 'booking_canceled',
    params: { offer: offerSnapshot.title, amountMinor },
    link: { screen: 'purchases' },
    dedupeKey: `booking_canceled_${id}`,
  }).catch(() => undefined);
}

/**
 * Horário cancelado pelo parceiro: toda reserva paga é reembolsada por inteiro (AGENTS.md §8.7) e o CNPJ
 * paga a multa de 20% do valor vendido (D14). O comprador é avisado no app e por e-mail (B13). Repetir a chamada só refaz o que falhou (chaves idempotentes).
 */
export async function cancelSlotByPartnerApplicationUseCase(
  actor: BookingActor,
  offerId: string,
  slotId: string
): Promise<{ canceledBookings: number; refundsRequested: number; failedRefunds: number }> {
  const affected = await cancelSlotByPartnerUseCase(actor, offerId, slotId);
  // As já canceladas entram numa repetição; a multa é idempotente e ignora repasse já cancelado.
  const paid = affected.filter((booking) => booking.status !== 'pending_payment');
  // Antes dos reembolsos, que reduzem o valor vendido; admin cancelando não gera multa automática.
  if (!actor.admin && paid.length > 0) {
    await chargeCancellationPenaltyApplicationUseCase({
      referenceType: 'booking_slot',
      referenceId: slotId,
      sales: paid.map((booking) => ({ referenceType: 'booking', referenceId: booking.id })),
    });
  }
  let refundsRequested = 0;
  let failedRefunds = 0;
  for (const booking of affected) {
    try {
      const refundMinor = await refundCanceledSlotBookingApplicationUseCase(booking.id, actor.uid);
      if (refundMinor > 0) {
        refundsRequested += 1;
        await tellBuyer(booking, refundMinor);
      }
    } catch (error) {
      failedRefunds += 1;
      console.error(
        { domain: 'bookings', operation: 'cancelSlotByPartner' },
        'reembolso não pedido',
        {
          bookingId: booking.id,
          message: error instanceof Error ? error.message : 'unknown',
        }
      );
    }
  }
  return { canceledBookings: affected.length, refundsRequested, failedRefunds };
}
