import { getCasePaymentCheckService } from '../factory';
import type { PaymentCheckDecision } from '../services/casePaymentCheckService';
import type { CaseOutcome, SupportCase } from '../types/supportCase';

export function finishPaymentCheckCaseUseCase(
  id: string,
  outcome: CaseOutcome,
  by: PaymentCheckDecision
): Promise<SupportCase> {
  return getCasePaymentCheckService().finish(id, outcome, by);
}
