import { getCaseworkApi } from '../../factory';
import type { ForwardInput } from '../../types/casework';

export function forwardCaseUseCase(id: string, input: ForwardInput) {
  return getCaseworkApi().forward(id, input);
}
