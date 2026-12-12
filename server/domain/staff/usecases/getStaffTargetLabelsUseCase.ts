import { getStaffTargetLabelService } from '../factory';
import type { StaffTargetLabel, StaffTargetRef } from '../services/staffTargetLabelService';

/**
 * Nome da pessoa, papel e grupo de cada alvo, para a Auditoria mostrar no lugar do id (AU1, AU2). A chave
 * é `staffTargetKey(alvo)`.
 */
export function getStaffTargetLabelsUseCase(
  targets: readonly StaffTargetRef[]
): Promise<Map<string, StaffTargetLabel>> {
  return getStaffTargetLabelService().labelsOf(targets);
}
