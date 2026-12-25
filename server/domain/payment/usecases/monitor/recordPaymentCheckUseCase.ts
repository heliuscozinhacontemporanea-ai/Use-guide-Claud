import { paymentCheckService } from '../../factory';
import type { PaymentCheckDay } from '../../types/paymentMonitor';

export function recordPaymentCheckUseCase(
  round: Pick<PaymentCheckDay, 'coveredUntil' | 'payments' | 'corrected' | 'casesOpened'>
): Promise<PaymentCheckDay> {
  return paymentCheckService.record(round);
}
