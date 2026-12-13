import { getStaffConsoleApi } from '../../factory';
import type { StaffGrantView } from '../../types/staffConsole';

/** EQ11: mantém a concessão na revisão aberta (um toque, sem motivo; fica na Auditoria). */
export function keepStaffGrantUseCase(grantId: string): Promise<StaffGrantView> {
  return getStaffConsoleApi().keepGrant(grantId);
}
