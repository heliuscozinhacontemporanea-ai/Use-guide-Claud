import { getStaffConsoleApi } from '../../factory';
import type { StaffInviteView } from '../../types/staffConsole';

/** EQ10c: convites abertos (inclusive vencidos), aceitos ou cancelados. */
export function listStaffInvitesUseCase(
  status: 'pending' | 'accepted' | 'revoked'
): Promise<StaffInviteView[]> {
  return getStaffConsoleApi().listInvites(status);
}
