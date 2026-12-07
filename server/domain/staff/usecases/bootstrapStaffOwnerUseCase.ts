import { getStaffOwnerService } from '../factory';
import type { StaffMember } from '../types/staffTypes';

/** Responsável do produto: só o script operacional `server/scripts/bootstrapStaffOwner.ts` chama. */
export function bootstrapStaffOwnerUseCase(input: {
  workEmail: string;
  displayName: string;
}): Promise<StaffMember> {
  return getStaffOwnerService().bootstrap(input);
}
