import { getStaffReviewService } from '../factory';
import type { StaffActor, StaffGrant } from '../types/staffTypes';

export function keepStaffGrantUseCase(
  actor: StaffActor,
  grantId: string
): Promise<{ grant: StaffGrant; changed: boolean }> {
  return getStaffReviewService().keep(actor, grantId);
}
