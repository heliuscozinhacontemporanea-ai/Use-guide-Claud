import { getCaseDisputeService } from '../factory';

export function recordCaseDisputeReturnedUseCase(id: string, amountMinor: number, dueAt: string) {
  return getCaseDisputeService().returnedByBank(id, amountMinor, dueAt);
}
