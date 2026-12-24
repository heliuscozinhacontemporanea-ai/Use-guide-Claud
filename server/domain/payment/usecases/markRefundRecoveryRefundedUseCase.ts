import { refundRecoveryService } from '../factory';
import type { RefundSource } from '../types/refundRecovery';

/** `null`: este reembolso nunca falhou. */
export function markRefundRecoveryRefundedUseCase(source: RefundSource, providerRefundId: string) {
  return refundRecoveryService.markRefunded(source, providerRefundId);
}
