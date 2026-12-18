import { getStaffGrantService } from '../factory';
import type { GrantRevocation } from '../services/staffGrantService';
import type { StaffActor } from '../types/staffTypes';
import type { GroupOwnerChoices } from '../utils/groupOwnership';

/** Tira o papel (EQ3c, EQ11b) e passa os grupos da pessoa quando era o papel que a deixava cuidar. */
export function revokeStaffGrantUseCase(
  actor: StaffActor,
  grantId: string,
  choices: GroupOwnerChoices
): Promise<GrantRevocation> {
  return getStaffGrantService().revoke(actor, grantId, choices);
}
