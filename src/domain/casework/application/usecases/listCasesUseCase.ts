import { getCaseworkApi } from '../../factory';
import type { CaseView } from '../../types/casework';

export function listCasesUseCase(view: CaseView, page: { limit: number; cursor?: string }) {
  return getCaseworkApi().listCases(view, page);
}
