import { refundPixPaymentService } from '../factory';

export function eraseExpiredRefundPixKeysUseCase(limit?: number): Promise<number> {
  return refundPixPaymentService.eraseExpiredKeys(limit);
}
