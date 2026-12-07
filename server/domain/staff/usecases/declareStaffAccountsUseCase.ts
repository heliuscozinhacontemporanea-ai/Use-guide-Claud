import { getStaffMemberService } from '../factory';
import type { StaffActor, StaffMember } from '../types/staffTypes';

/** Contas do app que a pessoa declara como dela (EN4, §7.11). */
export function declareStaffAccountsUseCase(
  actor: StaffActor,
  accountUids: readonly string[]
): Promise<StaffMember> {
  return getStaffMemberService().declareAccounts(actor, accountUids);
}
