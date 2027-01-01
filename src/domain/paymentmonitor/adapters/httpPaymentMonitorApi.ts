import { staffApiRequest } from '../../../shared/infrastructure/firebase/staffApiFetch';
import type { PaymentMonitorApiPort } from '../ports/paymentMonitorApiPort';
import type { PaymentChecks, StripeWatch } from '../types/paymentMonitor';

export class HttpPaymentMonitorApi implements PaymentMonitorApiPort {
  getChecks(): Promise<PaymentChecks> {
    return staffApiRequest('/payment-checks');
  }

  getStripeWatch(): Promise<StripeWatch> {
    return staffApiRequest('/stripe-watch');
  }
}
