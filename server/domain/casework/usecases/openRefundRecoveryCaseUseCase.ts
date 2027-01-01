import { getCaseRecoveryService } from '../factory';
import type { RefundRefusal } from '../services/caseRecoveryService';

export function openRefundRecoveryCaseUseCase(input: RefundRefusal) {
  return getCaseRecoveryService().open(input);
}
