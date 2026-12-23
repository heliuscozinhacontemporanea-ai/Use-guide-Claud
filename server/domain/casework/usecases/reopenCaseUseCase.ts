import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { CaseReopenReason } from '../types/caseReasons';

export function reopenCaseUseCase(agent: CaseAgent, id: string, reason: CaseReopenReason) {
  return getCaseDeskService().reopen(agent, id, reason);
}
