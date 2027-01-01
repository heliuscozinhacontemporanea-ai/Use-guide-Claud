import { refundPixPaymentService } from '../factory';

export function requestRefundPixUseCase(recoveryId: string, staffUid: string) {
  return refundPixPaymentService.request(recoveryId, staffUid);
}
