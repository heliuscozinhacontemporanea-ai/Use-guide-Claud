import { disputeService } from '../factory';

export function acceptDisputeUseCase(disputeId: string, staffUid: string) {
  return disputeService.accept(disputeId, staffUid);
}
