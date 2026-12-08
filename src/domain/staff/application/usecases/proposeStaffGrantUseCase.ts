import { getStaffConsoleApi } from '../../factory';
import type { GrantProposalInput, StaffGrantView } from '../../types/staffConsole';

/** EQ3: propõe o papel de um grupo para a pessoa; da camada 2 em diante, outra pessoa aprova. */
export function proposeStaffGrantUseCase(input: GrantProposalInput): Promise<StaffGrantView> {
  return getStaffConsoleApi().proposeGrant(input);
}
