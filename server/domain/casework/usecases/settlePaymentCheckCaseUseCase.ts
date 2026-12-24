import { getCasePaymentCheckService } from '../factory';
import type { CasePaymentCheckService } from '../services/casePaymentCheckService';

export function settlePaymentCheckCaseUseCase(
  ...args: Parameters<CasePaymentCheckService['settle']>
): Promise<void> {
  return getCasePaymentCheckService().settle(...args);
}
