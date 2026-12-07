import { getStaffMemberService } from '../factory';
import type { StaffActor, StaffMember } from '../types/staffTypes';

export function getStaffMemberUseCase(actor: StaffActor, uid: string): Promise<StaffMember> {
  return getStaffMemberService().get(actor, uid);
}
