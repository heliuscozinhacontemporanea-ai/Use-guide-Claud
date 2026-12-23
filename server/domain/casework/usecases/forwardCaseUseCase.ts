import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { CaseForwardReason } from '../types/caseReasons';
import type { CaseQueue } from '../types/supportCase';

export function forwardCaseUseCase(
  agent: CaseAgent,
  id: string,
  input: { to: CaseQueue; reason: CaseForwardReason; note: string },
  allowed: readonly CaseQueue[]
) {
  return getCaseDeskService().forward(agent, id, input, allowed);
}
