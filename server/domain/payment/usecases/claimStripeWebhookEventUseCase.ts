import { webhookEventService } from '../factory';
import type { WebhookEventClaimResult, WebhookEventSource } from '../ports/webhookEventLogPort';

export async function claimStripeWebhookEventUseCase(params: {
  eventId: string;
  eventType: string;
  source: WebhookEventSource;
}): Promise<WebhookEventClaimResult> {
  return webhookEventService.claim(params);
}
