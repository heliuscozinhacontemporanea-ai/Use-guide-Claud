import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { useCaseworkStore } from '../stores/useCaseworkStore';
import type { CaseDetail } from '../types/casework';
import { loadCase } from './useCaseDetail';

/** O caso mudou com outra pessoa: a tela mostra o motivo e lê de novo. */
const OUTDATED = new Set([
  'CASE_ALREADY_CLAIMED',
  'CASE_NOT_YOURS',
  'CASE_RESOLVED',
  'CASE_REOPEN_ENDED',
  'RETURN_ALREADY_ASKED',
  'RETURN_NOT_ASKED',
  'RECOVERY_WRONG_STEP',
  'RECOVERY_DISPUTED',
  'RECOVERY_ALREADY_RETURNED',
]);

/**
 * Roda uma ação e atualiza as telas abertas. Devolve `false` quando o caso foi para uma fila que a pessoa
 * não vê, e a página dele precisa fechar.
 */
export async function runCaseAction(
  id: string,
  action: () => Promise<CaseDetail | null>
): Promise<boolean> {
  const { put, changed } = useCaseworkStore.getState();
  try {
    const detail = await action();
    if (detail) put(detail);
    changed();
    return detail !== null;
  } catch (failure) {
    if (OUTDATED.has(stableErrorCode(failure))) void loadCase(id);
    throw failure;
  }
}
