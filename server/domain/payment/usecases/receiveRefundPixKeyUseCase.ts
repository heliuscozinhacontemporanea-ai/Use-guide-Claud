import { refundPixPaymentService } from '../factory';
import type { PixKeyKind } from '../types/refundRecovery';

export function receiveRefundPixKeyUseCase(
  recoveryId: string,
  recipientUid: string,
  input: { kind: PixKeyKind; value: string }
) {
  return refundPixPaymentService.receiveKey(recoveryId, recipientUid, input);
}
