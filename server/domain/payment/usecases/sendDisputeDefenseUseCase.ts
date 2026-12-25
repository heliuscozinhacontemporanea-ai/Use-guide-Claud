import { disputeService } from '../factory';
import type { DisputeDefense } from '../ports/disputeGatewayPort';

export function sendDisputeDefenseUseCase(
  disputeId: string,
  staffUid: string,
  defense: DisputeDefense
) {
  return disputeService.sendDefense(disputeId, staffUid, defense);
}
