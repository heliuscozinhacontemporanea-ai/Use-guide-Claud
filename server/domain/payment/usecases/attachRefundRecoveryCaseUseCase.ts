import { refundRecoveryService } from '../factory';

export function attachRefundRecoveryCaseUseCase(recoveryId: string, caseId: string) {
  return refundRecoveryService.attachCase(recoveryId, caseId);
}
