import { getCasePaymentCheckService } from '../factory';
import type { PaymentCheckTopic } from '../services/casePaymentCheckService';
import type { CaseAgent } from '../types/caseAgent';
import type { SupportCase } from '../types/supportCase';

export function listOpenPaymentCheckCasesUseCase(
  agent: CaseAgent,
  topics: readonly PaymentCheckTopic[]
): Promise<SupportCase[]> {
  return getCasePaymentCheckService().listOpen(agent, topics);
}
