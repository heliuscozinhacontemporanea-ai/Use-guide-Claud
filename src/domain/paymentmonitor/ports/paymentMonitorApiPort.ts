import type {
  PaymentChecks,
  PurchaseFunnel,
  PurchaseStepsPeriod,
  StripeWatch,
} from '../types/paymentMonitor';

export interface PaymentMonitorApiPort {
  getChecks(): Promise<PaymentChecks>;
  getStripeWatch(): Promise<StripeWatch>;
  getPurchaseSteps(days: PurchaseStepsPeriod): Promise<PurchaseFunnel>;
}
