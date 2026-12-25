import { stripeWatchService } from '../../factory';

export function attachStripeWatchCaseUseCase(caseId: string): Promise<void> {
  return stripeWatchService.attachCase(caseId);
}
