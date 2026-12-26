import { partnerShareService } from '../factory';
import type { RefundRecovery } from '../types/refundRecovery';

export function settlePartnerShareUseCase(recovery: RefundRecovery): Promise<void> {
  return partnerShareService.settle(recovery);
}
