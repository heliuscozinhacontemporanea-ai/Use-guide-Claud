import { getCaseDisputeService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

/** O caso assumido por quem age, e a contestação de que ele trata. */
export function getHeldDisputeCaseUseCase(agent: CaseAgent, id: string) {
  return getCaseDisputeService().held(agent, id);
}
