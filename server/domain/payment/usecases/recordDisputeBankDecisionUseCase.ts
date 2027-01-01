import { disputeService } from '../factory';
import type { DisputeResult } from '../types/paymentDispute';

export function recordDisputeBankDecisionUseCase(disputeId: string, result: DisputeResult) {
  return disputeService.recordBankDecision(disputeId, result);
}
