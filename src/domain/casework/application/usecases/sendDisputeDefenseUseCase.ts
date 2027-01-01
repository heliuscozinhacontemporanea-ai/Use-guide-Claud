import { getCaseworkApi } from '../../factory';

export function sendDisputeDefenseUseCase(id: string, addition: string) {
  return getCaseworkApi().sendDisputeDefense(id, addition);
}
