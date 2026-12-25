import { refundRecoveryService } from '../factory';

export function getRefundRecoveryUseCase(recoveryId: string) {
  return refundRecoveryService.get(recoveryId);
}
