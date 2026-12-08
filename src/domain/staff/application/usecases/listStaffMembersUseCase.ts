import { getStaffConsoleApi } from '../../factory';
import type { StaffMemberStatus, StaffMemberView, StaffPage } from '../../types/staffConsole';

/** EQ2: pessoas por situação (ativas, primeiro acesso, desligadas), paginadas por cursor. */
export function listStaffMembersUseCase(query: {
  status: StaffMemberStatus;
  cursor?: string;
}): Promise<StaffPage<StaffMemberView>> {
  return getStaffConsoleApi().listMembers(query);
}
