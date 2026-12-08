import { getStaffConsoleApi } from '../../factory';
import type { OffboardingReason, StaffDecision, StaffMemberView } from '../../types/staffConsole';

/** EQ3c: desliga a pessoa; o servidor encerra os papéis e as sessões na hora (§7.10). */
export function offboardStaffMemberUseCase(
  uid: string,
  decision: StaffDecision<OffboardingReason>
): Promise<StaffMemberView> {
  return getStaffConsoleApi().offboardMember(uid, decision);
}
