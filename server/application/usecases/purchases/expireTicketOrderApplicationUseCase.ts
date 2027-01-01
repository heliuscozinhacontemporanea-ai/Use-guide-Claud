import { cancelPaymentIntentUseCase } from '../../../domain/payment';
import {
  expireTicketOrderUseCase,
  getTicketOrderUseCase,
  TicketingDomainError,
} from '../../../domain/ticketing';
import type { OrchestrationActor } from '../orchestrationActor';
import { notifyPurchaseExpired } from './notifyPurchaseExpired';

/**
 * O app avisa que o tempo do pedido acabou: libera os ingressos na hora, sem esperar o job, com o mesmo
 * aviso ao comprador. Antes do prazo é quem voltou e mudou a escolha: a cobrança cai primeiro, para
 * ninguém pagar um pedido que já não existe, e não há o que avisar.
 */
export async function expireTicketOrderApplicationUseCase(
  actor: OrchestrationActor,
  orderId: string
): Promise<void> {
  const { order } = await getTicketOrderUseCase(actor, orderId);
  if (order.buyerId !== actor.uid && actor.admin !== true) {
    throw new TicketingDomainError('FORBIDDEN', 'Acesso negado a este pedido.');
  }
  const timeIsUp = !!order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now();
  if (
    !timeIsUp &&
    order.status === 'pending_payment' &&
    order.paymentIntentId &&
    !(await cancelPaymentIntentUseCase(order.paymentIntentId))
  ) {
    throw new TicketingDomainError(
      'PAYMENT_ALREADY_STARTED',
      'O pagamento do pedido anterior já foi feito ou está em análise no banco.'
    );
  }
  const { alreadyReleased } = await expireTicketOrderUseCase(orderId);
  if (alreadyReleased || !timeIsUp) return;
  await notifyPurchaseExpired({
    ...order,
    type: 'ticket_order',
    title: order.eventSnapshot?.title || '',
  });
}
