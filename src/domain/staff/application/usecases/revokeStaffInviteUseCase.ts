import { getStaffConsoleApi } from '../../factory';
import type {
  InviteRevocationReason,
  StaffDecision,
  StaffInviteView,
} from '../../types/staffConsole';

/** EQ10c: cancela um convite aberto; o link deixa de valer. */
export function revokeStaffInviteUseCase(
  id: string,
  decision: StaffDecision<InviteRevocationReason>
): Promise<StaffInviteView> {
  return getStaffConsoleApi().revokeInvite(id, decision);
}
