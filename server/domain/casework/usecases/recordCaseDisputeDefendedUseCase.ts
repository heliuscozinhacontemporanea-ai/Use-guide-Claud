import { getCaseDisputeService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function recordCaseDisputeDefendedUseCase(agent: CaseAgent, id: string, addition: string) {
  return getCaseDisputeService().defended(agent, id, addition);
}
