import { paymentAccountService } from '../factory';
import type { PayoutAccountCheck } from '../types/paymentAccount';

export function checkPayoutAccountUseCase(accountKey: string): Promise<PayoutAccountCheck | null> {
  return paymentAccountService.checkPayouts(accountKey);
}
