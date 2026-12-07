import { getStaffInviteService } from '../factory';
import type { StaffActor, StaffInvite } from '../types/staffTypes';

export function revokeStaffInviteUseCase(
  actor: StaffActor,
  inviteId: string
): Promise<StaffInvite> {
  return getStaffInviteService().revoke(actor, inviteId);
}
