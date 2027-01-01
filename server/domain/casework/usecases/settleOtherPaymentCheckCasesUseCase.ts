import { getCasePaymentCheckService } from '../factory';
import type { CasePaymentCheckService } from '../services/casePaymentCheckService';

export function settleOtherPaymentCheckCasesUseCase(
  ...args: Parameters<CasePaymentCheckService['settleOthers']>
): Promise<void> {
  return getCasePaymentCheckService().settleOthers(...args);
}
