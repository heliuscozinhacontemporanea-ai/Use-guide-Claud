import { getStaffGroupService } from '../factory';
import type { StaffGroupEntry } from '../services/staffGroupService';
import type { StaffActor } from '../types/staffTypes';

/** Grupos que a pessoa vê, com o "sem quem cuida" calculado (EQ4, D46). */
export function listStaffGroupsUseCase(actor: StaffActor): Promise<StaffGroupEntry[]> {
  return getStaffGroupService().list(actor);
}
