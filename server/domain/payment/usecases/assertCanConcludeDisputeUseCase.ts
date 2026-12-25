import { disputeService } from '../factory';
import type { DisputeOutcome } from '../types/paymentDispute';

export function assertCanConcludeDisputeUseCase(
  disputeId: string,
  outcome: Exclude<DisputeOutcome, 'won'>,
  partnerReplied: boolean
) {
  return disputeService.assertCanConclude(disputeId, outcome, partnerReplied);
}
