import { restoreDisputedBookingUseCase } from '../../../domain/bookings';
import { getEventOccurrenceByIdUseCase } from '../../../domain/events';
import { type PaymentDispute, reopenWonDisputeUseCase } from '../../../domain/payment';
import { restoreDisputedTicketOrderUseCase, TicketingDomainError } from '../../../domain/ticketing';
import { refundCanceledSlotBookingApplicationUseCase } from '../bookings/refundCanceledSlotBookingApplicationUseCase';
import { chargeCancellationPenaltyApplicationUseCase } from '../payouts/chargeCancellationPenaltyApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../processTicketRefundApplicationUseCase';

const DISPUTE_ACTOR = { uid: 'system:webhook', admin: true };

/** Como a compra ficou: valendo de novo ou devolvida, porque a data foi cancelada nesse meio-tempo. */
export interface RestoredPurchase {
  kept: boolean;
  penaltyMinor: number;
}

const KEPT: RestoredPurchase = { kept: true, penaltyMinor: 0 };

/**
 * Contestação ganha: a compra volta ao que era antes. Se o evento ou o horário foi cancelado enquanto o
 * banco decidia, o comprador recebe tudo de volta (B136), e o proprietário que cancelou paga a multa desta
 * venda, que ficou fora da multa do cancelamento (B145).
 */
export async function restorePurchaseAfterDispute({
  paymentIntentId,
  referenceType,
  referenceId,
}: PaymentDispute): Promise<RestoredPurchase> {
  await reopenWonDisputeUseCase(paymentIntentId);
  if (referenceType === 'ticket_order') return restoreOrder(referenceId);
  if (referenceType === 'booking') return restoreBooking(referenceId);
  return KEPT;
}

async function restoreBooking(bookingId: string): Promise<RestoredPurchase> {
  const { booking, slotCanceledBy } = await restoreDisputedBookingUseCase(bookingId);
  if (!slotCanceledBy) return KEPT;
  const penaltyMinor =
    slotCanceledBy === 'partner'
      ? await chargeCancellationPenaltyApplicationUseCase({
          referenceType: 'booking_slot',
          referenceId: `${booking.slotId}_${booking.id}`,
          sales: [{ referenceType: 'booking', referenceId: booking.id }],
        })
      : 0;
  await refundCanceledSlotBookingApplicationUseCase(bookingId, DISPUTE_ACTOR.uid);
  return { kept: false, penaltyMinor };
}

async function restoreOrder(orderId: string): Promise<RestoredPurchase> {
  const order = await restoreDisputedTicketOrderUseCase(orderId);
  if (order.status !== 'paid' && order.status !== 'partially_refunded') return KEPT;
  const occurrence = await getEventOccurrenceByIdUseCase(order.occurrenceId);
  if (occurrence?.status !== 'canceled') return KEPT;
  // Antes do reembolso, que zera o valor vendido; repetir o aviso não gera outra multa.
  const penaltyMinor =
    occurrence.canceledBy === 'partner'
      ? await chargeCancellationPenaltyApplicationUseCase({
          referenceType: 'event_occurrence',
          referenceId: `${occurrence.id}_${orderId}`,
          sales: [{ referenceType: 'ticket_order', referenceId: orderId }],
        })
      : 0;
  await processTicketRefundApplicationUseCase(DISPUTE_ACTOR, {
    orderId,
    reason: 'Data cancelada pela organização.',
    // A mesma chave do cancelamento da data: nunca devolve duas vezes.
    idempotencyKey: `cancel_occ_${order.occurrenceId}_ord_${orderId}`,
    isEventCanceledByOrganizer: true,
  }).catch((error: unknown) => {
    // Recusa de regra (ex.: um ingresso já entrou) não muda se o Stripe reenviar o aviso.
    if (!(error instanceof TicketingDomainError)) throw error;
    console.error({ domain: 'ticketing', operation: 'dispute.won' }, 'reembolso não pedido', {
      orderId,
      code: error.code,
    });
  });
  return { kept: false, penaltyMinor };
}
