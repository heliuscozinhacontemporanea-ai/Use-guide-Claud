import { getStaffConsoleApi } from '../../factory';
import type {
  GrantRevocationReason,
  StaffDecision,
  StaffGrantView,
} from '../../types/staffConsole';

/** EQ3b: encerra um papel ativo ou retira uma proposta ainda pendente. */
export function revokeStaffGrantUseCase(
  id: string,
  decision: StaffDecision<GrantRevocationReason>
): Promise<StaffGrantView> {
  return getStaffConsoleApi().revokeGrant(id, decision);
}
