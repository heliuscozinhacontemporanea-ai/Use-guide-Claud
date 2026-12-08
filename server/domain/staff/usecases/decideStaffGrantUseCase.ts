import { getStaffGrantService } from '../factory';
import type { GrantDecision } from '../services/staffGrantService';
import type { StaffActor } from '../types/staffTypes';

export function decideStaffGrantUseCase(
  actor: StaffActor,
  grantId: string,
  approve: boolean
): Promise<GrantDecision> {
  return getStaffGrantService().decide(actor, grantId, approve);
}
