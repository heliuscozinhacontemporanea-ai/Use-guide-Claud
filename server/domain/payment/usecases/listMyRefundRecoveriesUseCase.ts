import { refundRecoveryService } from '../factory';

export function listMyRefundRecoveriesUseCase(buyerUid: string) {
  return refundRecoveryService.listForBuyer(buyerUid);
}
