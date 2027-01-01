import { ticketOrderService } from '../factory';
import type { TicketOrder } from '../types/ticketingTypes';

export function restoreDisputedTicketOrderUseCase(orderId: string): Promise<TicketOrder> {
  return ticketOrderService.restoreDisputedOrder(orderId);
}
