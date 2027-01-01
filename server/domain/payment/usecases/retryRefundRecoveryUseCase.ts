import { refundRecoveryService } from '../factory';

export function retryRefundRecoveryUseCase(recoveryId: string) {
  return refundRecoveryService.retry(recoveryId);
}
