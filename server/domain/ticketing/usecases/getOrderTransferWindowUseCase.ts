import { readTransferWindow, type TransferWindow } from '../services/transferEligibility';
import type { TicketOrder } from '../types/ticketingTypes';

/** Se os ingressos do pedido ainda podem passar para outra pessoa, e até quando (D54). */
export function getOrderTransferWindowUseCase(order: TicketOrder): Promise<TransferWindow> {
  return readTransferWindow(order);
}
