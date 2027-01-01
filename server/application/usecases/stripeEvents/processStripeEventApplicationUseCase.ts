import {
  claimStripeWebhookEventUseCase,
  completeStripeWebhookEventUseCase,
  getPaymentReferenceUseCase,
  releaseStripeWebhookEventUseCase,
  type VerifiedWebhookEvent,
  type WebhookEventSource,
} from '../../../domain/payment';
import { reconcileStripeWebhookEventApplicationUseCase } from '../reconcileStripeWebhookEventApplicationUseCase';

export type StripeEventResult = 'processed' | 'already_processed' | 'in_progress' | 'failed';

const PURCHASES: ReadonlySet<string> = new Set(['ticket_order', 'booking']);

/** A busca confirmou uma compra; pagamento atrasado que ela devolveu (D52) não conta. */
async function confirmedPurchase(event: VerifiedWebhookEvent): Promise<boolean> {
  if (event.type !== 'payment_intent.succeeded') return false;
  const metadata = event.dataObject.metadata as Record<string, string> | undefined;
  if (!PURCHASES.has(metadata?.referenceType ?? '')) return false;
  const reference = await getPaymentReferenceUseCase(String(event.dataObject.id || ''));
  return reference?.status === 'succeeded';
}

/**
 * Trata um aviso do Stripe uma vez só, venha ele da entrega ou da busca (AGENTS.md §8.6). Falha ao reservar
 * sobe como erro; falha ao tratar libera o aviso para uma nova tentativa.
 */
export async function processStripeEventApplicationUseCase(
  event: VerifiedWebhookEvent,
  source: WebhookEventSource
): Promise<StripeEventResult> {
  const claim = await claimStripeWebhookEventUseCase({
    eventId: event.id,
    eventType: event.type,
    source,
  });
  if (claim !== 'claimed') return claim;

  const details = { eventId: event.id, type: event.type, source };
  try {
    await reconcileStripeWebhookEventApplicationUseCase(event);
    await completeStripeWebhookEventUseCase(event.id, {
      recoveredPurchase: source === 'search' && (await confirmedPurchase(event)),
    });
    console.info({ domain: 'payment', operation: 'stripeEvent' }, 'processado', details);
    return 'processed';
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    console.error({ domain: 'payment', operation: 'stripeEvent' }, 'falhou', {
      ...details,
      message,
    });
    await releaseStripeWebhookEventUseCase(event.id, message).catch(() => undefined);
    return 'failed';
  }
}
