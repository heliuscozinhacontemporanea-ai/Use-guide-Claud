import { getCaseworkApi } from '../../factory';

export function revealPixKeyUseCase(id: string) {
  return getCaseworkApi().revealPixKey(id);
}
