import { getStaffGroupService } from '../factory';
import type { StaffGroup, StaffMember } from '../types/staffTypes';

/** Os grupos em que a própria pessoa tem papel; não depende de permissão de Equipe. */
export function listOwnStaffGroupsUseCase(member: StaffMember): Promise<StaffGroup[]> {
  return getStaffGroupService().ofMember(member);
}
