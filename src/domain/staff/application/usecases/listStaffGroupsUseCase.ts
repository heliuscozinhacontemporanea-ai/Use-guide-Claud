import { getStaffConsoleApi } from '../../factory';
import type { StaffGroupView } from '../../types/staffConsole';

/** EQ4: os grupos que a pessoa pode ver. */
export function listStaffGroupsUseCase(): Promise<StaffGroupView[]> {
  return getStaffConsoleApi().listGroups();
}
