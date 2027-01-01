import type { ResumeCheck } from '../../../../shared/utils/resumePurchase';
import { ticketingAdapter } from '../../factory';
import type { TicketOrder } from '../../types/ticketing';
import type { KeptTickets } from '../../utils/keptTickets';
import { availableQuantities } from '../../utils/ticketQuantities';

/** O pedido que ficou pela metade ainda tem ingresso? Devolve a escolha pronta para o evento (D56). */
export async function checkTicketOrderResumeUseCase(
  order: Pick<TicketOrder, 'id' | 'occurrenceId'>
): Promise<ResumeCheck<KeptTickets>> {
  const [items, ticketTypes] = await Promise.all([
    ticketingAdapter.getOrderItems(order.id),
    ticketingAdapter.listPublicTicketTypes(order.occurrenceId),
  ]);
  const quantities: Record<string, number> = {};
  for (const { ticketTypeId, quantity } of items) {
    quantities[ticketTypeId] = (quantities[ticketTypeId] ?? 0) + quantity;
  }
  const total = (of: Record<string, number>) => Object.values(of).reduce((sum, n) => sum + n, 0);
  const left = total(availableQuantities(quantities, ticketTypes));
  if (left === 0) return { state: 'soldOut' };
  if (left < total(quantities)) return { state: 'tooFew' };
  return { state: 'open', choice: { occurrenceId: order.occurrenceId, quantities } };
}
