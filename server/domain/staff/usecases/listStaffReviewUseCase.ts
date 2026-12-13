import { getStaffReviewService } from '../factory';
import type { StaffReviewView } from '../services/staffReviewService';
import type { StaffActor } from '../types/staffTypes';

export function listStaffReviewUseCase(actor: StaffActor): Promise<StaffReviewView> {
  return getStaffReviewService().list(actor);
}
