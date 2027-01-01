import { webhookEventService } from '../factory';

export async function completeStripeWebhookEventUseCase(
  eventId: string,
  details?: { recoveredPurchase?: boolean }
): Promise<void> {
  return webhookEventService.complete(eventId, details);
}
