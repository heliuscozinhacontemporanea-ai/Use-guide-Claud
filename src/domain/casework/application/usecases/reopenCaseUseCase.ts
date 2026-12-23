import { getCaseworkApi } from '../../factory';
import type { ReopenReason } from '../../types/casework';

export function reopenCaseUseCase(id: string, reason: ReopenReason) {
  return getCaseworkApi().reopen(id, reason);
}
