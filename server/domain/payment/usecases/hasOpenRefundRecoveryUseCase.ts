import { refundRecoveryService } from '../factory';

export function hasOpenRefundRecoveryUseCase(recipientUid: string): Promise<boolean> {
  return refundRecoveryService.hasOpenFor(recipientUid);
}
