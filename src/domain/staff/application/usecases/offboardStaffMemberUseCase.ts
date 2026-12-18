import { getStaffConsoleApi } from '../../factory';
import type {
  OffboardingReason,
  StaffHandoverDecision,
  StaffMemberView,
} from '../../types/staffConsole';

/**
 * EQ3b: desliga a pessoa; o servidor encerra os papéis e as sessões na hora (§7.10) e passa os grupos dela
 * para quem foi escolhido (D46).
 */
export function offboardStaffMemberUseCase(
  uid: string,
  decision: StaffHandoverDecision<OffboardingReason>
): Promise<StaffMemberView> {
  return getStaffConsoleApi().offboardMember(uid, decision);
}
