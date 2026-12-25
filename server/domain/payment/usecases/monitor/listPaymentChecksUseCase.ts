import { paymentCheckService } from '../../factory';
import type { PaymentCheckDay } from '../../types/paymentMonitor';

export function listPaymentChecksUseCase(limit: number): Promise<PaymentCheckDay[]> {
  return paymentCheckService.listDays(limit);
}
