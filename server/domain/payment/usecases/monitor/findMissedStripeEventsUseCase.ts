import { stripeWatchService } from '../../factory';
import type { MissedStripeEvents } from '../../types/paymentMonitor';

export function findMissedStripeEventsUseCase(): Promise<MissedStripeEvents> {
  return stripeWatchService.findMissed();
}
