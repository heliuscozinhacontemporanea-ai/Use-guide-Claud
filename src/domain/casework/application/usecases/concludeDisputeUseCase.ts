import { getCaseworkApi } from '../../factory';
import type { DisputeConcludeInput } from '../../types/casework';

export function concludeDisputeUseCase(id: string, input: DisputeConcludeInput) {
  return getCaseworkApi().concludeDispute(id, input);
}
