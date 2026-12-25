import { disputeService } from '../factory';

export function getDisputeUseCase(disputeId: string) {
  return disputeService.get(disputeId);
}
