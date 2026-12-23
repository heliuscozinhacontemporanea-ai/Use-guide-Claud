import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function fixCaseIncidentUseCase(agent: CaseAgent, id: string, note: string) {
  return getCaseDeskService().fixIncident(agent, id, note);
}
