import { refundPixPaymentService } from '../factory';

export function askAnotherRefundPixKeyUseCase(recoveryId: string) {
  return refundPixPaymentService.askAnotherKey(recoveryId);
}
