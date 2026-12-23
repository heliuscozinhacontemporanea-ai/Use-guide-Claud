import { userService } from '../factory';
import type { ExactUserQuery } from '../ports/userPort';

/** Só para a busca do console, com permissão e registro na Auditoria (§7.11). */
export function findUserUidsByExactUseCase(query: ExactUserQuery, limit = 5): Promise<string[]> {
  return userService.findUidsByExact(query, limit);
}
