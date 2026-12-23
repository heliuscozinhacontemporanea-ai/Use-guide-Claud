import { getCaseworkApi } from '../../factory';

export function getCaseUseCase(id: string) {
  return getCaseworkApi().getCase(id);
}
