import { getCasePaymentCheckService } from '../factory';
import type { PaymentCheckFinding } from '../services/casePaymentCheckService';

/** `opened`: falso quando o achado já tem caso. */
export function openPaymentCheckCaseUseCase(finding: PaymentCheckFinding) {
  return getCasePaymentCheckService().open(finding);
}
