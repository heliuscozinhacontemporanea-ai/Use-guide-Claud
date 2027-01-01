import { refundRecoveryService } from '../factory';

export function hasOpenRefundRecoveryUseCase(buyerUid: string): Promise<boolean> {
  return refundRecoveryService.hasOpenForBuyer(buyerUid);
}
