import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function claimCaseUseCase(agent: CaseAgent, id: string) {
  return getCaseDeskService().claim(agent, id);
}
