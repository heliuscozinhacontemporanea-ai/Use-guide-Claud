import { stripeWatchService } from '../../factory';
import type { StripeWatchSummary } from '../../types/paymentMonitor';

export function getStripeWatchSummaryUseCase(): Promise<StripeWatchSummary> {
  return stripeWatchService.getSummary();
}
