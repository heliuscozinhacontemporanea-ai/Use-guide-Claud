import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function recordCasePixRequestedUseCase(agent: CaseAgent, id: string, amountMinor: number) {
  return getCaseRecoveryService().pixRequested(agent, id, amountMinor);
}
