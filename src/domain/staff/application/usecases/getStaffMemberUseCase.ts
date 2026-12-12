import { getStaffConsoleApi } from '../../factory';
import type { StaffMemberView } from '../../types/staffConsole';

/** EQ3: a ficha de uma pessoa da equipe. */
export function getStaffMemberUseCase(uid: string): Promise<StaffMemberView> {
  return getStaffConsoleApi().getMember(uid);
}
