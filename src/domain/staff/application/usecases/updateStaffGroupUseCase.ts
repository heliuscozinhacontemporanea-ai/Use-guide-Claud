import { getStaffConsoleApi } from '../../factory';
import type { StaffGroupPatch, StaffGroupView } from '../../types/staffConsole';

/** EQ5b: muda nome, escopo ou responsável de um grupo. */
export function updateStaffGroupUseCase(
  id: string,
  patch: StaffGroupPatch
): Promise<StaffGroupView> {
  return getStaffConsoleApi().updateGroup(id, patch);
}
