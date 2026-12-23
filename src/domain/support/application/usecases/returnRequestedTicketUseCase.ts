import { getSupportCaseApi } from '../../factory';
import type { SupportCase } from '../../types/supportCase';

/** Quem recebeu o ingresso por engano devolve para quem comprou (D54, decisão 4). */
export function returnRequestedTicketUseCase(id: string): Promise<SupportCase> {
  return getSupportCaseApi().returnTicket(id);
}
