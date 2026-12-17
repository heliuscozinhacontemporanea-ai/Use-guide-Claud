import { getStaffMemberService } from '../factory';
import type { StaffOffboarding } from '../services/staffMemberService';
import type { StaffActor } from '../types/staffTypes';
import type { GroupOwnerChoices } from '../utils/groupOwnership';

/** Desliga na hora: sessões, papéis, conta da equipe e os grupos dela para quem foi escolhido (EQ3b). */
export function offboardStaffMemberUseCase(
  actor: StaffActor,
  uid: string,
  choices: GroupOwnerChoices
): Promise<StaffOffboarding> {
  return getStaffMemberService().offboard(actor, uid, choices);
}
