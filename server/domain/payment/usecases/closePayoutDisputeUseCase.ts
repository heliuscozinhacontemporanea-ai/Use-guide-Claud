import { payoutService } from '../factory';
import type { DisputeOutcome } from '../types/paymentDispute';
import type { PayoutEntry } from '../types/payoutEntry';

export function closePayoutDisputeUseCase(
  paymentIntentId: string,
  outcome: DisputeOutcome
): Promise<PayoutEntry | null> {
  return payoutService.closeDispute(paymentIntentId, outcome);
}
