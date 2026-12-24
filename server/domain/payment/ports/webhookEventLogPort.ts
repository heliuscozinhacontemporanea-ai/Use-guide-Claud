export type WebhookEventClaimResult = 'claimed' | 'already_processed' | 'in_progress';

/** O Stripe entregou o aviso, ou a busca foi atrás dele (D56). */
export type WebhookEventSource = 'delivery' | 'search';

export interface WebhookEventRecord {
  status: 'processing' | 'processed' | 'failed';
  /** Quando o Stripe entregou; `null` se só a busca encontrou. */
  receivedAt: string | null;
  /** Fim da reserva de quem está processando, em ms. */
  leaseExpiresAt: number | null;
}

/** Registro dos avisos do Stripe: idempotência em duas fases (AGENTS.md §8.6) e o que o vigia mede. */
export interface WebhookEventLogPort {
  claim(params: {
    eventId: string;
    eventType: string;
    leaseMs: number;
    source: WebhookEventSource;
  }): Promise<WebhookEventClaimResult>;
  /** `recoveredPurchase`: a busca confirmou uma compra que o aviso não confirmou. */
  complete(eventId: string, details?: { recoveredPurchase?: boolean }): Promise<void>;
  release(eventId: string, errorMessage: string): Promise<void>;
  /** Registros que existem, por ID do aviso. */
  getMany(eventIds: string[]): Promise<Map<string, WebhookEventRecord>>;
  getLastReceivedAt(): Promise<string | null>;
  /** Avisos que falharam, ou que só a busca encontrou, desde `sinceIso`. */
  countProblemsSince(sinceIso: string): Promise<number>;
  countRecoveredPurchasesSince(sinceIso: string): Promise<number>;
}
