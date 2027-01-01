import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { PixDeclineReason } from '../types/caseReasons';

export function recordCasePixDecidedUseCase(
  agent: CaseAgent,
  id: string,
  decision: {
    approved: boolean;
    requestedBy: string | null;
    reason?: PixDeclineReason;
    note?: string;
  }
) {
  return getCaseRecoveryService().pixDecided(agent, id, decision);
}
