import { getCaseService } from '../factory';
import type { CaseSubject } from '../types/supportCase';

export function listSubjectCasesUseCase(type: CaseSubject['type'], id: string) {
  return getCaseService().listBySubject(type, id);
}
