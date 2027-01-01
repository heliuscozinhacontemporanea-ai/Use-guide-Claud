import { getCaseRecoveryService } from '../factory';
import type { CaseOutcome } from '../types/supportCase';

export function finishRefundRecoveryCaseUseCase(
  id: string,
  outcome: Extract<CaseOutcome, 'refund_sent' | 'settled_by_dispute'>,
  staffUid: string | null = null
) {
  return getCaseRecoveryService().finish(id, outcome, staffUid);
}
