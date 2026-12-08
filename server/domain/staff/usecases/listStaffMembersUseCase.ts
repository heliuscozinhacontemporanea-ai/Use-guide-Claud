import { getStaffMemberService } from '../factory';
import type { StaffPage } from '../ports/staffStorePort';
import type { StaffActor, StaffMember, StaffMemberStatus } from '../types/staffTypes';

export function listStaffMembersUseCase(
  actor: StaffActor,
  query: { limit: number; cursor?: string; status?: StaffMemberStatus }
): Promise<StaffPage<StaffMember>> {
  return getStaffMemberService().list(actor, query);
}
