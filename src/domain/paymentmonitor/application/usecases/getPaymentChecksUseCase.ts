import { getPaymentMonitorApi } from '../../factory';

export function getPaymentChecksUseCase() {
  return getPaymentMonitorApi().getChecks();
}
