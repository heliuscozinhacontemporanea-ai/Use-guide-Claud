import { getCaseRecoveryService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

/** O caso assumido por quem age, e o reembolso de que ele trata. */
export function getHeldRecoveryCaseUseCase(agent: CaseAgent, id: string) {
  return getCaseRecoveryService().held(agent, id);
}
