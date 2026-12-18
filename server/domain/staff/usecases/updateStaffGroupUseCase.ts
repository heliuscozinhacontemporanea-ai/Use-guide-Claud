import { getStaffGroupService } from '../factory';
import type { StaffGroupPatch, StaffGroupUpdate } from '../services/staffGroupService';
import type { StaffActor } from '../types/staffTypes';

export function updateStaffGroupUseCase(
  actor: StaffActor,
  groupId: string,
  patch: StaffGroupPatch
): Promise<StaffGroupUpdate> {
  return getStaffGroupService().update(actor, groupId, patch);
}
