import { ticketOrderService } from '../factory';
import type { TicketOrder } from '../types/ticketingTypes';

/** Recusa do banco: o pedido segue aberto para outra tentativa até o prazo acabar. */
export function markTicketOrderPaymentFailedUseCase(orderId: string): Promise<TicketOrder> {
  return ticketOrderService.updateOrderPaymentState(orderId, 'payment_failed');
}
