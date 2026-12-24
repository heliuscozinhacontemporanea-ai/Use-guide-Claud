import { stripeWatchService } from '../../factory';
import type { MissedStripeEvents, StripeWatchAlert } from '../../types/paymentMonitor';

export function finishStripeWatchRoundUseCase(round: {
  found: MissedStripeEvents;
  /** Tratados agora, ou que já estavam tratados. */
  settled: string[];
  failed: string[];
}): Promise<{ before: StripeWatchAlert | null; alert: StripeWatchAlert | null }> {
  return stripeWatchService.finishRound(round);
}
