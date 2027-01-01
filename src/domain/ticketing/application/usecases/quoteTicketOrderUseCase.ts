import { ticketingAdapter } from '../../factory';
import type { TicketOrderQuoteInput } from '../../ports/ticketingPort';

/** Preço da escolha com o cupom conferido, antes de reservar; quem calcula é o servidor (D56). */
export function quoteTicketOrderUseCase(input: TicketOrderQuoteInput) {
  return ticketingAdapter.quoteOrder(input);
}
