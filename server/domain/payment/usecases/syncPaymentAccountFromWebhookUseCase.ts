import { paymentAccountService } from '../factory';
import type { PaymentAccountFollowUp } from '../types/paymentAccount';

export function syncPaymentAccountFromWebhookUseCase(
  stripeAccountId: string
): Promise<PaymentAccountFollowUp | null> {
  return paymentAccountService.syncFromWebhook(stripeAccountId);
}
