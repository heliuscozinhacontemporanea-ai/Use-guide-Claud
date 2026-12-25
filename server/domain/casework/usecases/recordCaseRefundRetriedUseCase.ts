import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function recordCaseRefundRetriedUseCase(
  agent: CaseAgent,
  id: string,
  result: { refusedAgain: boolean; needsKey: boolean }
) {
  return getCaseRecoveryService().retried(agent, id, result);
}
