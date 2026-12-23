import { getCaseReturnService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { ManualReturnReason } from '../types/caseReasons';

export function finishManualReturnUseCase(
  agent: CaseAgent,
  id: string,
  input: { reason: ManualReturnReason; note: string }
) {
  return getCaseReturnService().finishManualReturn(agent, id, input);
}
