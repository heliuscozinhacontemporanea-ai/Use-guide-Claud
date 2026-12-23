import { getCaseworkApi } from '../../factory';
import type { ManualReturnInput } from '../../types/casework';

export function returnTicketByTeamUseCase(id: string, input: ManualReturnInput) {
  return getCaseworkApi().returnByTeam(id, input);
}
