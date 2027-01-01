import { refundPixPaymentService } from '../factory';

export function decideRefundPixUseCase(
  recoveryId: string,
  staffUid: string,
  decision: { approve: boolean; alone: boolean }
) {
  return refundPixPaymentService.decide(recoveryId, staffUid, decision);
}
