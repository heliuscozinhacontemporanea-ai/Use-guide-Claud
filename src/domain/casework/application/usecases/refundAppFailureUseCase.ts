import { getCaseworkApi } from '../../factory';
import type { AppFailureInput } from '../../types/casework';

export function refundAppFailureUseCase(id: string, input: AppFailureInput) {
  return getCaseworkApi().refundAppFailure(id, input);
}
