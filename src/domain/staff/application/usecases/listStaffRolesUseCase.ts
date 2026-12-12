import { getStaffConsoleApi } from '../../factory';
import type { StaffRoleView } from '../../types/staffConsole';

/** Os 22 papéis, definidos no código do servidor (EQ6, EQ7 e o treinamento do papel). */
export function listStaffRolesUseCase(): Promise<StaffRoleView[]> {
  return getStaffConsoleApi().listRoles();
}
