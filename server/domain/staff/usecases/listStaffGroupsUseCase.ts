import { getStaffGroupService } from '../factory';
import type { StaffActor, StaffGroup } from '../types/staffTypes';

export function listStaffGroupsUseCase(actor: StaffActor): Promise<StaffGroup[]> {
  return getStaffGroupService().list(actor);
}
