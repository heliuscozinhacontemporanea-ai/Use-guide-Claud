import { getCaseDisputeService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { DisputeAcceptReason } from '../types/caseReasons';

export function recordCaseDisputeAcceptedUseCase(
  agent: CaseAgent,
  id: string,
  reason: DisputeAcceptReason,
  note: string
) {
  return getCaseDisputeService().accepted(agent, id, reason, note);
}
