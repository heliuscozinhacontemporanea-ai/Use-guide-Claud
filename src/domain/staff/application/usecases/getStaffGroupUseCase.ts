import { getStaffConsoleApi } from '../../factory';
import type { StaffGroupView } from '../../types/staffConsole';

/** EQ5: um grupo, com papel, escopo e responsável. */
export function getStaffGroupUseCase(id: string): Promise<StaffGroupView> {
  return getStaffConsoleApi().getGroup(id);
}
