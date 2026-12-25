import { disputeService } from '../factory';
import type { DisputeOutcome } from '../types/paymentDispute';

/** Encerra a contestação depois de o repasse ter sido decidido. */
export function settleDisputeUseCase(disputeId: string, outcome: DisputeOutcome) {
  return disputeService.settle(disputeId, outcome);
}
