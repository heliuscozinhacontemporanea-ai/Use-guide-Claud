import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { SupportCase } from '../types/supportCase';

export function reportCaseFailureUseCase(
  agent: CaseAgent,
  id: string,
  note: string
): Promise<SupportCase> {
  return getCaseDeskService().reportFailure(agent, id, note);
}
