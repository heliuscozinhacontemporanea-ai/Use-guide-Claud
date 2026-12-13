import { getStaffInviteService } from '../factory';
import type { IssuedStaffInvite } from '../services/staffInviteService';
import type { StaffActor } from '../types/staffTypes';

/** Convite de uso único por 72 h para um grupo (EQ10). */
export function createStaffInviteUseCase(
  actor: StaffActor,
  input: { workEmail: string; groupId: string; endsOn?: string }
): Promise<IssuedStaffInvite> {
  return getStaffInviteService().create(actor, input);
}
