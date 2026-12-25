import { paymentAccountService } from '../factory';
import type { PaymentAccountFollowUp } from '../types/paymentAccount';

/** Job do dia: cadastro de cada conta como está no Stripe, mesmo que um aviso dele tenha se perdido (D56). */
export function refreshPaymentAccountsUseCase(limit = 100): Promise<PaymentAccountFollowUp[]> {
  return paymentAccountService.refresh(limit);
}
