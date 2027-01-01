import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function recordCasePaidByPixUseCase(agent: CaseAgent, id: string, amountMinor: number) {
  return getCaseRecoveryService().paidByPix(agent, id, amountMinor);
}
