import { getCaseworkApi } from '../../factory';

export function claimCaseUseCase(id: string) {
  return getCaseworkApi().claim(id);
}
