import { payoutService } from '../factory';
import type { PayoutEntry } from '../types/payoutEntry';

/** Um reembolso desta venda ainda não está resolvido: o repasse espera. Sem entrada, não faz nada. */
export function holdPayoutForRefundUseCase(
  referenceType: string,
  referenceId: string
): Promise<PayoutEntry | null> {
  return payoutService.hold(referenceType, referenceId, 'refund');
}
