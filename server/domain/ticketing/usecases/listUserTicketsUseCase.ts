import { ticketOrderService } from '../factory';
import type { TicketingActorContext } from '../services/ticketingAccess';
import type { WalletTicket } from '../types/ticketingTypes';

export async function listUserTicketsUseCase(
  actor: TicketingActorContext
): Promise<WalletTicket[]> {
  return ticketOrderService.listUserTickets(actor);
}
