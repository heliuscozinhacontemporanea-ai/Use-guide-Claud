import { getCaseDeskService } from '../factory';
import type { SupportCase } from '../types/supportCase';

export function openCaseIncidentUseCase(
  parent: SupportCase,
  input: { staffUid: string | null; note: string }
) {
  return getCaseDeskService().openIncident(parent, input);
}
