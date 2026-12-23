import { type CasePage, type CaseView, listDeskCasesUseCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';

export function listDeskCasesApplicationUseCase(
  actor: StaffActor,
  view: CaseView,
  page: { limit: number; cursor?: string }
): Promise<CasePage> {
  return listDeskCasesUseCase(caseAgentOf(actor), view, page);
}
