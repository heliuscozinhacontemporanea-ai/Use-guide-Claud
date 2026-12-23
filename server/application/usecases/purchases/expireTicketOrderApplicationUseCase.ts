import {
  expireTicketOrderUseCase,
  getTicketOrderUseCase,
  TicketingDomainError,
} from '../../../domain/ticketing';
import type { OrchestrationActor } from '../orchestrationActor';
import { notifyPurchaseExpired } from './notifyPurchaseExpired';

/**
 * O app avisa que o tempo do pedido acabou: libera os ingressos na hora, sem esperar o job, com o mesmo
 * aviso ao comprador. Antes do prazo é desistência, e não há o que avisar.
 */
export async function expireTicketOrderApplicationUseCase(
  actor: OrchestrationActor,
  orderId: string
): Promise<void> {
  const { order } = await getTicketOrderUseCase(actor, orderId);
  if (order.buyerId !== actor.uid && actor.admin !== true) {
    throw new TicketingDomainError('FORBIDDEN', 'Acesso negado a este pedido.');
  }
  const { alreadyReleased } = await expireTicketOrderUseCase(orderId);
  const timeIsUp = !!order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now();
  if (alreadyReleased || !timeIsUp) return;
  await notifyPurchaseExpired({ ...order, title: order.eventSnapshot?.title || '' });
}
