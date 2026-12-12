import { getStaffConsoleApi } from '../../factory';
import type { StaffInviteInput, StaffIssuedInvite } from '../../types/staffConsole';

/** EQ10, EQ10b: o link do convite volta só nesta resposta. */
export function createStaffInviteUseCase(input: StaffInviteInput): Promise<StaffIssuedInvite> {
  return getStaffConsoleApi().createInvite(input);
}
