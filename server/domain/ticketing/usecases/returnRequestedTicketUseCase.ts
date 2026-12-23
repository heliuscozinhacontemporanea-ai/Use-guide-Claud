import { ticketHolderService } from '../factory';
import type { Ticket } from '../types/ticketingTypes';

/** Devolução pedida pela equipe; quem chama confere que o pedido existe (D54, decisão 4). */
export function returnRequestedTicketUseCase(params: {
  ticketId: string;
  actorUid: string;
  actorType: 'user' | 'admin';
}): Promise<{ newTicket: Ticket; previousOwnerUid: string }> {
  return ticketHolderService.returnRequestedTicket(params);
}
