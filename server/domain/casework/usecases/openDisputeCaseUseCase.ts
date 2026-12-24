import { getCaseDisputeService } from '../factory';
import type { DisputeCaseStart } from '../services/caseDisputeService';

export function openDisputeCaseUseCase(input: DisputeCaseStart) {
  return getCaseDisputeService().open(input);
}
