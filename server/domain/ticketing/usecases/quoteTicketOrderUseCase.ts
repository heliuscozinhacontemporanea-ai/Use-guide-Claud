import { ticketOrderService } from '../factory';
import type { TicketingActorContext } from '../services/ticketingAccess';
import type { TicketOrderQuote } from '../services/ticketOrderService';

/** Quanto custa a escolha, com o cupom conferido (D56). Não reserva ingresso nem gasta o cupom. */
export function quoteTicketOrderUseCase(
  actor: TicketingActorContext,
  input: {
    occurrenceId: string;
    items: Array<{ ticketTypeId: string; quantity: number }>;
    promoCode?: string;
  }
): Promise<TicketOrderQuote> {
  return ticketOrderService.quoteTicketOrder(actor, input);
}
