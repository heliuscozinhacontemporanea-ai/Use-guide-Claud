import { getStaffGrantService } from '../factory';
import type { StaffActor, StaffGrant } from '../types/staffTypes';

export function revokeStaffGrantUseCase(actor: StaffActor, grantId: string): Promise<StaffGrant> {
  return getStaffGrantService().revoke(actor, grantId);
}
