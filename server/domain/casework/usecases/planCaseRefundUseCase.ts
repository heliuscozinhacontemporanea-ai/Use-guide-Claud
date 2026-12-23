import { getCaseRefundService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';

export function planCaseRefundUseCase(
  agent: CaseAgent,
  id: string,
  input: { amountMinor: number; limitMinor: number | null }
) {
  return getCaseRefundService().plan(agent, id, input);
}
