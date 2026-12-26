import { refundRecoveryService } from '../factory';

export function listMyRefundRecoveriesUseCase(recipientUid: string) {
  return refundRecoveryService.listForRecipient(recipientUid);
}
