import { getCaseworkApi } from '../../factory';

export function requestPixUseCase(id: string) {
  return getCaseworkApi().requestPix(id);
}
