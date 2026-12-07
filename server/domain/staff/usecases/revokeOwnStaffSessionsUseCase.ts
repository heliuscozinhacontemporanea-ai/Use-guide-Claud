import { getStaffMemberService } from '../factory';
import type { StaffActor } from '../types/staffTypes';

export function revokeOwnStaffSessionsUseCase(actor: StaffActor): Promise<void> {
  return getStaffMemberService().revokeOwnSessions(actor);
}
