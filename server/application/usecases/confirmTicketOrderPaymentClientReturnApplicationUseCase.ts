import {
  PaymentDomainError,
  retrievePaymentIntentUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  getTicketOrderUseCase,
  markTicketOrderPaymentFailedUseCase,
  type Ticket,
  TicketingDomainError,
  type TicketOrder,
} from '../../domain/ticketing';
import type { OrchestrationActor } from './orchestrationActor';
import { toPurchasePaymentMethod } from './purchases/paymentIntentFacts';

type OrderWithTickets = { order: TicketOrder; tickets: Ticket[] };

/**
 * O app volta do pagamento e adianta a confirmação que o webhook faria. Só vale para o pagamento criado
 * para este pedido, com o mesmo valor (D52); o que chegou depois do prazo é devolvido pelo webhook.
 */
export async function confirmTicketOrderPaymentClientReturnApplicationUseCase(
  actor: OrchestrationActor,
  params: { orderId: string; paymentIntentId: string }
): Promise<OrderWithTickets> {
  const { order } = await getTicketOrderUseCase(actor, params.orderId);
  if (order.buyerId !== actor.uid && actor.admin !== true) {
    throw new TicketingDomainError('FORBIDDEN', 'Acesso negado a este pedido.');
  }
  if (!order.paymentIntentId || order.paymentIntentId !== params.paymentIntentId) {
    throw new PaymentDomainError('FORBIDDEN', 'O pagamento não pertence ao pedido informado.', 403);
  }

  if (!order.paidAt) {
    const pi = await retrievePaymentIntentUseCase(params.paymentIntentId);
    if (pi.status === 'succeeded') {
      await updatePaymentTransactionStatusUseCase(pi.id, 'succeeded');
      try {
        const { order: paid, tickets } = await confirmTicketOrderPaymentUseCase({
          orderId: order.id,
          paymentId: pi.id,
          paymentIntentId: pi.id,
          amountMinor: pi.amountMinor,
          paymentMethod: toPurchasePaymentMethod(pi.paymentMethodType),
        });
        return { order: paid, tickets };
      } catch (error) {
        const late =
          error instanceof TicketingDomainError && error.code === 'LATE_PAYMENT_REJECTED';
        if (!late) throw error;
      }
    } else if (pi.status === 'canceled') {
      await updatePaymentTransactionStatusUseCase(pi.id, 'canceled');
      await markTicketOrderPaymentFailedUseCase(order.id);
    }
  }

  const current = await getTicketOrderUseCase(actor, order.id);
  return { order: current.order, tickets: current.tickets };
}
