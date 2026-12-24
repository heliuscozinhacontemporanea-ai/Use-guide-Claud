import type {
  WebhookEventClaimResult,
  WebhookEventLogPort,
  WebhookEventSource,
} from '../ports/webhookEventLogPort';

/** Quem cair no meio do tratamento segura o aviso por este tempo; depois ele pode ser tratado de novo. */
const LEASE_MS = 5 * 60_000;

/** Cada aviso do Stripe é tratado uma vez: reservar, tratar e só então marcar como feito (§8.6). */
export class WebhookEventService {
  constructor(private readonly log: WebhookEventLogPort) {}

  claim(params: {
    eventId: string;
    eventType: string;
    source: WebhookEventSource;
  }): Promise<WebhookEventClaimResult> {
    return this.log.claim({ ...params, leaseMs: LEASE_MS });
  }

  complete(eventId: string, details?: { recoveredPurchase?: boolean }): Promise<void> {
    return this.log.complete(eventId, details);
  }

  release(eventId: string, errorMessage: string): Promise<void> {
    return this.log.release(eventId, errorMessage);
  }
}
