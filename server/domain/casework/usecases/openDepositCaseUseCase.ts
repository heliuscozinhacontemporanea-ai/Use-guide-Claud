import { getCaseDepositService } from '../factory';
import type { DepositRefusal } from '../services/caseDepositService';

export function openDepositCaseUseCase(input: DepositRefusal) {
  return getCaseDepositService().open(input);
}
