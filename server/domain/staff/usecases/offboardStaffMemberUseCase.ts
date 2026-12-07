import { getStaffMemberService } from '../factory';
import type { StaffActor, StaffMember } from '../types/staffTypes';

/** Desliga na hora: sessões, papéis e conta da equipe (EQ3b). */
export function offboardStaffMemberUseCase(actor: StaffActor, uid: string): Promise<StaffMember> {
  return getStaffMemberService().offboard(actor, uid);
}
