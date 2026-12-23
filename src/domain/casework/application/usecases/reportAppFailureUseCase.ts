import { getCaseworkApi } from '../../factory';

export function reportAppFailureUseCase(id: string, note: string) {
  return getCaseworkApi().reportFailure(id, note);
}
