import { getStaffConsoleApi } from '../../factory';
import type { StaffGroupInput, StaffGroupView } from '../../types/staffConsole';

/** EQ5b: grupo novo; o papel não muda depois de criado. */
export function createStaffGroupUseCase(input: StaffGroupInput): Promise<StaffGroupView> {
  return getStaffConsoleApi().createGroup(input);
}
