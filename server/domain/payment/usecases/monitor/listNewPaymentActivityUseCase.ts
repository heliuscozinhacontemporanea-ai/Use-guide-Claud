import { paymentCheckService } from '../../factory';
import type { PaymentActivity } from '../../services/paymentCheckService';

export function listNewPaymentActivityUseCase(): Promise<PaymentActivity> {
  return paymentCheckService.listNewActivity();
}
