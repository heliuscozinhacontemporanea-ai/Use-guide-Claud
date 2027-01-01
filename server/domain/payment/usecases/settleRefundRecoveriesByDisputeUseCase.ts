import { refundRecoveryService } from '../factory';

export function settleRefundRecoveriesByDisputeUseCase(paymentIntentId: string) {
  return refundRecoveryService.settleByDispute(paymentIntentId);
}
