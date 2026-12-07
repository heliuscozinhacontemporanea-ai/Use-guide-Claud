import { getStaffGroupService } from '../factory';
import type { StaffGroupPatch } from '../services/staffGroupService';
import type { StaffActor, StaffGroup } from '../types/staffTypes';

export function updateStaffGroupUseCase(
  actor: StaffActor,
  groupId: string,
  patch: StaffGroupPatch
): Promise<StaffGroup> {
  return getStaffGroupService().update(actor, groupId, patch);
}
