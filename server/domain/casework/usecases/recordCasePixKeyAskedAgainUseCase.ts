import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { PixKeyProblem } from '../types/caseReasons';

export function recordCasePixKeyAskedAgainUseCase(
  agent: CaseAgent,
  id: string,
  reason: PixKeyProblem
) {
  return getCaseRecoveryService().keyAskedAgain(agent, id, reason);
}
