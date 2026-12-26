import { getPaymentMonitorApi } from '../../factory';
import type { PurchaseStepsPeriod } from '../../types/paymentMonitor';

export function getPurchaseStepsUseCase(days: PurchaseStepsPeriod) {
  return getPaymentMonitorApi().getPurchaseSteps(days);
}
