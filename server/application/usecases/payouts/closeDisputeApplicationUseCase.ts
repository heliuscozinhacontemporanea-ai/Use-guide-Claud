import { restoreDisputedBookingUseCase } from '../../../domain/bookings';
import { getEventOccurrenceByIdUseCase } from '../../../domain/events';
import {
  closePayoutDisputeUseCase,
  getPaymentReferenceUseCase,
  reopenWonDisputeUseCase,
} from '../../../domain/payment';
import { restoreDisputedTicketOrderUseCase, TicketingDomainError } from '../../../domain/ticketing';
import { refundCanceledSlotBookingApplicationUseCase } from '../bookings/refundCanceledSlotBookingApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../processTicketRefundApplicationUseCase';
import { disputeOutcomeApplicationUseCase } from './disputeOutcomeApplicationUseCase';

const DISPUTE_ACTOR = { uid: 'system:webhook', admin: true };

/**
 * Contestação encerrada. Ganha, a compra volta ao que era antes; se o evento ou o horário foi cancelado
 * enquanto o banco decidia, o comprador recebe tudo de volta (B136). O repasse só anda depois disso.
 */
export async function closeDisputeApplicationUseCase(
  paymentIntentId: string,
  stripeStatus: string
): Promise<void> {
  const outcome = await disputeOutcomeApplicationUseCase(paymentIntentId, stripeStatus);
  if (outcome === 'won') await restorePurchase(paymentIntentId);
  await closePayoutDisputeUseCase(paymentIntentId, outcome);
}

async function restorePurchase(paymentIntentId: string): Promise<void> {
  await reopenWonDisputeUseCase(paymentIntentId);
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (reference?.referenceType === 'ticket_order') await restoreOrder(reference.referenceId);
  if (reference?.referenceType === 'booking') {
    const { slotCanceled } = await restoreDisputedBookingUseCase(reference.referenceId);
    if (slotCanceled) {
      await refundCanceledSlotBookingApplicationUseCase(reference.referenceId, DISPUTE_ACTOR.uid);
    }
  }
}

async function restoreOrder(orderId: string): Promise<void> {
  const order = await restoreDisputedTicketOrderUseCase(orderId);
  if (order.status !== 'paid' && order.status !== 'partially_refunded') return;
  const occurrence = await getEventOccurrenceByIdUseCase(order.occurrenceId);
  if (occurrence?.status !== 'canceled') return;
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
}
