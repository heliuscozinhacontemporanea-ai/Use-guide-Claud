import { refundPixPaymentService } from '../factory';

export function markRefundPaidByPixUseCase(
  recoveryId: string,
  staffUid: string,
  transactionCode: string
) {
  return refundPixPaymentService.markPaid(recoveryId, staffUid, transactionCode);
}
