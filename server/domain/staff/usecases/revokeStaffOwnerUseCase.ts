import { getStaffOwnerService } from '../factory';
import type { StaffMember } from '../types/staffTypes';

/** Só o script operacional `server/scripts/revokeStaffOwner.ts` chama; nunca uma rota da API. */
export function revokeStaffOwnerUseCase(input: {
  workEmail: string;
}): Promise<{ member: StaffMember; groups: number }> {
  return getStaffOwnerService().revoke(input);
}
