import { getCaseReturnService } from '../factory';
import type { AskReturnInput } from '../services/caseReturnService';
import type { CaseAgent } from '../types/caseAgent';

export function askTicketReturnUseCase(agent: CaseAgent, id: string, input: AskReturnInput) {
  return getCaseReturnService().ask(agent, id, input);
}
