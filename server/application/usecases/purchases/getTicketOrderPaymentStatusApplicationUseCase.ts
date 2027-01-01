import { getTicketOrderUseCase, OrderNotFoundError } from '../../../domain/ticketing';
import type { TicketOrderStatus } from '../../../domain/ticketing';
import type { OrchestrationActor } from '../orchestrationActor';
import type { PurchasePaymentStatus } from './purchasePaymentStatus';
import { skipReminderOnScreen } from './purchaseReminder';
import { type PurchasePaymentState, resolvePaymentOutcome } from './resolvePaymentOutcome';

const PHASE: Record<TicketOrderStatus, PurchasePaymentState['phase']> = {
  pending_payment: 'open',
  payment_processing: 'open',
  payment_failed: 'open',
  paid: 'paid',
  partially_refunded: 'paid',
  expired: 'expired',
  refunded: 'closed',
  canceled: 'closed',
  chargeback: 'closed',
};

/** Em que ponto está o pagamento do pedido, só para quem comprou (D52). */
export async function getTicketOrderPaymentStatusApplicationUseCase(
  actor: OrchestrationActor,
  orderId: string
): Promise<PurchasePaymentStatus> {
  const { order } = await getTicketOrderUseCase(actor, orderId);
  if (order.buyerId !== actor.uid) throw new OrderNotFoundError();
  const expiresAt = order.expiresAt ?? null;
  if (PHASE[order.status] === 'open') {
    await skipReminderOnScreen({ type: 'ticket_order', id: order.id }, expiresAt);
  }
  return {
    id: order.id,
    code: order.code,
    outcome: await resolvePaymentOutcome({
      phase: PHASE[order.status],
      expiresAt,
      paymentIntentId: order.paymentIntentId,
    }),
    itemId: order.eventListingId,
    title: order.eventSnapshot?.title ?? '',
    totalMinor: order.totalMinor,
    expiresAt,
    serverNow: new Date().toISOString(),
    timeZone: order.eventSnapshot?.timeZone ?? null,
    city: order.eventSnapshot?.city ?? null,
  };
}
