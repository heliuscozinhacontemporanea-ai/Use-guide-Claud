import { getStaffReviewService } from '../factory';
import type { ClosedStaffGrant } from '../services/staffReviewService';

/** Job diário do fim da revisão e do acesso temporário (D45). */
export function closeEndedStaffGrantsUseCase(): Promise<ClosedStaffGrant[]> {
  return getStaffReviewService().closeEnded();
}
