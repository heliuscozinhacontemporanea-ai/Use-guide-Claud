import { refundRecoveryService } from '../factory';
import type { RefundFailure } from '../services/refundRecoveryService';

/** Reembolso que não chegou ao comprador: abre a recuperação e retém o repasse da venda. */
export function recordRefundFailureUseCase(failure: RefundFailure) {
  return refundRecoveryService.recordFailure(failure);
}
