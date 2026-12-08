import { getStaffGroupService } from '../factory';
import type { StaffActor, StaffGroup } from '../types/staffTypes';

export function getStaffGroupUseCase(actor: StaffActor, groupId: string): Promise<StaffGroup> {
  return getStaffGroupService().get(actor, groupId);
}
