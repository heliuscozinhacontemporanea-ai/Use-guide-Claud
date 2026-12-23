import { ticketOrderService } from '../factory';
import type { TicketOrder } from '../types/ticketingTypes';

export function markTicketOrderDisputedUseCase(orderId: string): Promise<TicketOrder> {
  return ticketOrderService.updateOrderPaymentState(orderId, 'chargeback');
}
