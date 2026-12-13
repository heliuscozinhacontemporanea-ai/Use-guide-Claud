import { getStaffConsoleApi } from '../../factory';
import type { StaffReviewView } from '../../types/staffConsole';

/** EQ11: a revisão de acessos aberta (ou a próxima) e quem a pessoa revisa. */
export function getStaffReviewUseCase(): Promise<StaffReviewView> {
  return getStaffConsoleApi().getReview();
}
