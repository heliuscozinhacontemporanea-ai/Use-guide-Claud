import { getStaffGroupService } from '../factory';
import type { StaffGroupEntry } from '../services/staffGroupService';
import type { StaffActor } from '../types/staffTypes';

/** O grupo com o "sem quem cuida" calculado (EQ5, D46). */
export function getStaffGroupUseCase(actor: StaffActor, groupId: string): Promise<StaffGroupEntry> {
  return getStaffGroupService().get(actor, groupId);
}
