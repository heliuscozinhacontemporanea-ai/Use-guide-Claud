import { ticketOrderService } from '../factory';
import type { TicketOrder } from '../types/ticketingTypes';

export function endDisputedTicketOrderUseCase(orderId: string): Promise<TicketOrder> {
  return ticketOrderService.endDisputedOrder(orderId);
}
