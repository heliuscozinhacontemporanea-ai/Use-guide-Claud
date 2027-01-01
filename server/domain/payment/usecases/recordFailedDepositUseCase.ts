import { paymentAccountService } from '../factory';
import type { FailedDepositNotice, PaymentAccountFollowUp } from '../types/paymentAccount';

/** Depósito que o banco do parceiro devolveu para o Stripe (D56). */
export function recordFailedDepositUseCase(
  stripeAccountId: string,
  deposit: FailedDepositNotice
): Promise<PaymentAccountFollowUp | null> {
  return paymentAccountService.recordFailedDeposit(stripeAccountId, deposit);
}
