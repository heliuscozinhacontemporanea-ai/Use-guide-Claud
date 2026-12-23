import { ticketRefundService } from '../factory';
import type { Refund } from '../types/ticketingTypes';

/** Reembolsos do pedido, do mais recente ao mais antigo. Quem chama confere a posse ou a permissão. */
export function listOrderRefundsUseCase(orderId: string): Promise<Refund[]> {
  return ticketRefundService.listForOrder(orderId);
}
