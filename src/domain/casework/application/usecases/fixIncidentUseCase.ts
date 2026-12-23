import { getCaseworkApi } from '../../factory';

export function fixIncidentUseCase(id: string, note: string) {
  return getCaseworkApi().fixIncident(id, note);
}
