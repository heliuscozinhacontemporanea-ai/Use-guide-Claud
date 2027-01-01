import type { PaymentChecks, StripeWatch } from '../types/paymentMonitor';

export interface PaymentMonitorApiPort {
  getChecks(): Promise<PaymentChecks>;
  getStripeWatch(): Promise<StripeWatch>;
}
