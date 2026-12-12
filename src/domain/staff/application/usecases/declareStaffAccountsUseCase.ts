import { getStaffConsoleApi } from '../../factory';
import type { StaffMemberView } from '../../types/staffConsole';

/** EN4c: as contas do app que são da pessoa (pelo @), para o console não entregar o que é dela. */
export function declareStaffAccountsUseCase(usernames: string[]): Promise<StaffMemberView> {
  return getStaffConsoleApi().declareAccounts(usernames);
}
