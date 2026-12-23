import { getCaseDeskService } from '../factory';
import type { CaseView } from '../services/caseDeskService';
import type { CaseAgent } from '../types/caseAgent';

export function listDeskCasesUseCase(
  agent: CaseAgent,
  view: CaseView,
  page: { limit: number; cursor?: string }
) {
  return getCaseDeskService().list(agent, view, page);
}
