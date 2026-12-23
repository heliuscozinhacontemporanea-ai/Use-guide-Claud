import { getCaseReturnService } from '../factory';

export function escalateOverdueReturnsUseCase() {
  return getCaseReturnService().escalateOverdue();
}
