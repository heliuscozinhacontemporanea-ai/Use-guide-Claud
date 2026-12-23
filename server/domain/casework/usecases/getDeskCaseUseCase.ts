import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function getDeskCaseUseCase(agent: CaseAgent, id: string) {
  return getCaseDeskService().detail(agent, id);
}
