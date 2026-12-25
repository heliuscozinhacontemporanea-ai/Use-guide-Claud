import { refundRecoveryService } from '../factory';
import type { RefundRecovery } from '../types/refundRecovery';

/** Só depois do desconto no repasse: antes, o proprietário receberia o valor inteiro. */
export function releaseRefundRecoveryPayoutUseCase(recovery: RefundRecovery): Promise<void> {
  return refundRecoveryService.releasePayout(recovery);
}
