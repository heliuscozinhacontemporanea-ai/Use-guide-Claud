import { disputeService } from '../factory';

export function attachDisputeCaseUseCase(disputeId: string, caseId: string) {
  return disputeService.attachCase(disputeId, caseId);
}
