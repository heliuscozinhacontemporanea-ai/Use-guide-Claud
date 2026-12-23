import { getCaseRefundService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { AppFailureReason } from '../types/caseReasons';

export function requestCaseRefundApprovalUseCase(
  agent: CaseAgent,
  id: string,
  input: { amountMinor: number; reason: AppFailureReason }
) {
  return getCaseRefundService().requestApproval(agent, id, input);
}
