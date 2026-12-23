import { getCaseworkApi } from '../../factory';

export function releaseCaseUseCase(id: string) {
  return getCaseworkApi().release(id);
}
