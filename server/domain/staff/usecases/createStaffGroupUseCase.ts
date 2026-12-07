import { getStaffGroupService } from '../factory';
import type { StaffGroupInput } from '../services/staffGroupService';
import type { StaffActor, StaffGroup } from '../types/staffTypes';

export function createStaffGroupUseCase(
  actor: StaffActor,
  input: StaffGroupInput
): Promise<StaffGroup> {
  return getStaffGroupService().create(actor, input);
}
