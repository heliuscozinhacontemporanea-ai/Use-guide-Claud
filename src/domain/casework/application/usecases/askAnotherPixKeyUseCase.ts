import { getCaseworkApi } from '../../factory';
import type { PixKeyProblem } from '../../types/casework';

export function askAnotherPixKeyUseCase(id: string, reason: PixKeyProblem) {
  return getCaseworkApi().askAnotherPixKey(id, reason);
}
