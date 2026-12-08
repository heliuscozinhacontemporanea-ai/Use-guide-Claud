import { getStaffConsoleApi } from '../../factory';
import type { GrantDecisionInput, StaffGrantView } from '../../types/staffConsole';

/**
 * EQ9b: aprova ou recusa uma proposta. Sem outra pessoa que aprove, o servidor pede a segunda etapa
 * recente (`STEP_UP_REQUIRED`, §7.11) e a tela confirma a senha e o código antes de tentar de novo.
 */
export function decideStaffGrantUseCase(
  id: string,
  decision: GrantDecisionInput
): Promise<StaffGrantView> {
  return getStaffConsoleApi().decideGrant(id, decision);
}
