import { getTicketOrderUseCase, OrderNotFoundError } from '../../../domain/ticketing';
import type { OrchestrationActor } from '../orchestrationActor';
import { assertTicketOrderPayable } from './assertTicketOrderPayable';
import { type PayPurchaseInput, type PayPurchaseResult, payPurchase } from './payPurchase';

/** Paga um pedido de ingresso. Quem confirma a compra é o webhook (AGENTS.md §8.4). */
export async function payTicketOrderApplicationUseCase(
  actor: OrchestrationActor,
  orderId: string,
  input: PayPurchaseInput,
  appUrl: string
): Promise<PayPurchaseResult> {
  const { order } = await getTicketOrderUseCase(actor, orderId);
  if (order.buyerId !== actor.uid) throw new OrderNotFoundError();
  if (order.paidAt && order.paymentIntentId) {
    return {
      outcome: 'submitted',
      paymentIntentId: order.paymentIntentId,
      status: 'succeeded',
      clientSecret: null,
      declineCode: null,
    };
  }
  assertTicketOrderPayable(order);
  return payPurchase(
    {
      paymentIntentId: order.paymentIntentId,
      baseMinor: order.totalMinor,
      serviceStartsAt: order.eventSnapshot?.startsAt ?? new Date().toISOString(),
      payBy: order.expiresAt,
      returnUrl: `${appUrl}/checkout/result?orderId=${encodeURIComponent(order.id)}`,
    },
    input
  );
}
