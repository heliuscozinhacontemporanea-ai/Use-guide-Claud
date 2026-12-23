import { getCaseService } from '../factory';
import type { TransferredTicket } from '../services/caseService';

export function recordTicketTransferredUseCase(input: TransferredTicket): Promise<void> {
  return getCaseService().ticketTransferred(input);
}
