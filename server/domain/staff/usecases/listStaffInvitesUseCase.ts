import { getStaffInviteService } from '../factory';
import type { StaffActor, StaffInvite, StaffInviteStatus } from '../types/staffTypes';

export function listStaffInvitesUseCase(
  actor: StaffActor,
  status: StaffInviteStatus
): Promise<StaffInvite[]> {
  return getStaffInviteService().list(actor, status);
}
