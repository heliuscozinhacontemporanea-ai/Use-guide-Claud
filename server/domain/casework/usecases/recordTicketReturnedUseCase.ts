import { getCaseReturnService } from '../factory';

export function recordTicketReturnedUseCase(ticketId: string) {
  return getCaseReturnService().returned(ticketId);
}
