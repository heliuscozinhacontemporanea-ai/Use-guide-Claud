import { getCaseReturnService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function getPendingManualReturnUseCase(agent: CaseAgent, id: string) {
  return getCaseReturnService().pendingManualReturn(agent, id);
}
