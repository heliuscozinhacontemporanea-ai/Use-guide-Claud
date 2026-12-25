import { getCasePaymentCheckService } from '../factory';
import type { PaymentCheckTopic } from '../services/casePaymentCheckService';
import type { CaseAgent } from '../types/caseAgent';

/** O caso assumido por quem age, e o pagamento de que ele trata. */
export function getHeldPaymentCheckCaseUseCase(
  agent: CaseAgent,
  id: string,
  topic: PaymentCheckTopic
) {
  return getCasePaymentCheckService().held(agent, id, topic);
}
