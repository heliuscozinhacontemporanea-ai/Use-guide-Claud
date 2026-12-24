import { getPaymentMonitorApi } from '../../factory';

export function getStripeWatchUseCase() {
  return getPaymentMonitorApi().getStripeWatch();
}
