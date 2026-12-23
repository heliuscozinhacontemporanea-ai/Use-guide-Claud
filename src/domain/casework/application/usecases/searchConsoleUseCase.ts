import { getCaseworkApi } from '../../factory';

export function searchConsoleUseCase(text: string) {
  return getCaseworkApi().search(text.trim());
}
