import { webhookEventService } from '../factory';

export async function releaseStripeWebhookEventUseCase(
  eventId: string,
  errorMessage: string
): Promise<void> {
  return webhookEventService.release(eventId, errorMessage);
}
