import { getCaseworkApi } from '../../factory';
import type { DisputeAcceptInput } from '../../types/casework';

export function acceptDisputeUseCase(id: string, input: DisputeAcceptInput) {
  return getCaseworkApi().acceptDispute(id, input);
}
