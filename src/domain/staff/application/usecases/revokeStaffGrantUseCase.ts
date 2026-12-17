import { getStaffConsoleApi } from '../../factory';
import type {
  GrantRevocationReason,
  StaffGrantView,
  StaffHandoverDecision,
} from '../../types/staffConsole';

/**
 * EQ3c e EQ11b: encerra um papel ativo ou retira uma proposta pendente. Quando era o papel que deixava a
 * pessoa cuidar de grupos, leva o novo dono de cada um (D46).
 */
export function revokeStaffGrantUseCase(
  id: string,
  decision: StaffHandoverDecision<GrantRevocationReason> & { inReview?: boolean }
): Promise<StaffGrantView> {
  return getStaffConsoleApi().revokeGrant(id, decision);
}
