import { getCaseDeskService } from '../factory';
import type { OpenCaseByTeamInput } from '../services/caseDeskService';
import type { CaseAgent } from '../types/caseAgent';
import type { SupportCase } from '../types/supportCase';

export function openCaseByTeamUseCase(
  agent: CaseAgent,
  input: OpenCaseByTeamInput
): Promise<SupportCase> {
  return getCaseDeskService().openByTeam(agent, input);
}
