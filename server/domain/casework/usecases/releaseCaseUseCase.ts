import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function releaseCaseUseCase(agent: CaseAgent, id: string) {
  return getCaseDeskService().release(agent, id);
}
