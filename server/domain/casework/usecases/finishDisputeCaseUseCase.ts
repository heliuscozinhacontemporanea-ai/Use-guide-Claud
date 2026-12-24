import { getCaseDisputeService } from '../factory';
import type { CaseDisputeService } from '../services/caseDisputeService';

type Finish = Parameters<CaseDisputeService['finish']>;

export function finishDisputeCaseUseCase(id: string, outcome: Finish[1], by: Finish[2] = null) {
  return getCaseDisputeService().finish(id, outcome, by);
}
