import { getCaseworkApi } from '../../factory';
import type { ReplyInput } from '../../types/casework';

export function replyCaseUseCase(id: string, input: ReplyInput) {
  return getCaseworkApi().reply(id, input);
}
