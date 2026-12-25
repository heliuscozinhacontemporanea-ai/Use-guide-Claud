import { getEventListingByIdUseCase, getEventOccurrenceByIdUseCase } from '../../../events';
import { TicketingDomainError } from '../../errors/ticketingDomainError';
import type { TicketingPort } from '../../ports/ticketingPort';
import { isOpenOrderStatus } from '../../types/ticketingTypes';

/** Sessão aberta para venda: evento publicado e dentro da janela de vendas. */
export async function loadOccurrenceOnSale(occurrenceId: string, nowMs: number) {
  const occurrence = await getEventOccurrenceByIdUseCase(occurrenceId);
  if (!occurrence) {
    throw new TicketingDomainError('NOT_FOUND', 'Data do evento não encontrada.');
  }
  if (occurrence.status !== 'scheduled') {
    throw new TicketingDomainError(
      'EVENT_DATE_NOT_ON_SALE',
      'Esta data não está aberta para venda de ingressos.'
    );
  }

  const listing = await getEventListingByIdUseCase(occurrence.eventListingId);
  if (listing?.status !== 'published' || listing.visibility === 'private') {
    throw new TicketingDomainError('EVENT_DATE_NOT_ON_SALE', 'Este evento não está à venda.');
  }

  if (occurrence.salesStartsAt && nowMs < new Date(occurrence.salesStartsAt).getTime()) {
    throw new TicketingDomainError(
      'SALES_NOT_STARTED',
      'As vendas para esta data ainda não começaram.'
    );
  }
  const effectiveEnd = occurrence.salesEndsAt || occurrence.startsAt;
  if (nowMs > new Date(effectiveEnd).getTime()) {
    throw new TicketingDomainError('SALES_ENDED', 'As vendas desta data já terminaram.');
  }
  return { occurrence, listing };
}

/** Limite de ingressos por comprador na sessão, contando os emitidos e os reservados em pedidos abertos. */
export async function assertBuyerWithinTicketLimit(
  port: TicketingPort,
  params: { buyerUid: string; occurrenceId: string; requested: number; max: number; nowMs: number }
): Promise<void> {
  const { buyerUid, occurrenceId, nowMs } = params;
  const occurrenceTickets = await port.listTicketsByOccurrenceId(occurrenceId);
  const occurrenceOrders = await port.listOrdersByOccurrenceId(occurrenceId);
  const activeHolderTicketsCount = occurrenceTickets.filter(
    (t) =>
      t.ownerUserId === buyerUid &&
      (t.status === 'reserved' ||
        t.status === 'issued' ||
        t.status === 'disputed' ||
        t.status === 'checked_in')
  ).length;
  const activePendingOrders = occurrenceOrders.filter(
    (o) =>
      o.buyerId === buyerUid &&
      isOpenOrderStatus(o.status) &&
      (!o.expiresAt || new Date(o.expiresAt).getTime() > nowMs)
  );
  let activeReservedOrderTicketsCount = 0;
  for (const pendingOrder of activePendingOrders) {
    const orderItems = await port.listOrderItemsByOrderId(pendingOrder.id);
    activeReservedOrderTicketsCount += orderItems.reduce((sum, oi) => sum + oi.quantity, 0);
  }
  if (activeHolderTicketsCount + activeReservedOrderTicketsCount + params.requested > params.max) {
    throw new TicketingDomainError(
      'TICKET_LIMIT_REACHED',
      `O limite nesta data é de ${params.max} ingressos por pessoa.`
    );
  }
}
