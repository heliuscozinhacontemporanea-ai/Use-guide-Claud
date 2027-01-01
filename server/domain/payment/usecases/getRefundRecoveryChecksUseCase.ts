import { refundRecoveryInspector } from '../factory';
import type { RefundRecovery, RefundRecoveryChecks } from '../types/refundRecovery';

/** O que o Stripe e os outros reembolsos dizem agora, para quem aprova. */
export async function getRefundRecoveryChecksUseCase(
  recovery: RefundRecovery
): Promise<RefundRecoveryChecks> {
  return (await refundRecoveryInspector.inspect(recovery)).checks;
}
