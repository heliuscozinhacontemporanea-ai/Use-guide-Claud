import type {
  WebhookEventClaimResult,
  WebhookEventLogPort,
  WebhookEventRecord,
  WebhookEventSource,
} from '../ports/webhookEventLogPort';

interface Row extends WebhookEventRecord {
  problemAt: string | null;
  recoveredPurchaseAt: string | null;
}

/** Só para testes (AGENTS.md §2.2 item 7). */
export class InMemoryWebhookEventLog implements WebhookEventLogPort {
  readonly rows = new Map<string, Row>();
  constructor(private readonly now: () => Date) {}

  async claim(params: {
    eventId: string;
    eventType: string;
    leaseMs: number;
    source: WebhookEventSource;
  }): Promise<WebhookEventClaimResult> {
    const now = this.now();
    const row = this.rows.get(params.eventId);
    const receivedAt = params.source === 'delivery' ? now.toISOString() : (row?.receivedAt ?? null);
    if (row?.status === 'processed') {
      this.rows.set(params.eventId, { ...row, receivedAt });
      return 'already_processed';
    }
    if (row?.status === 'processing' && (row.leaseExpiresAt ?? 0) > now.getTime()) {
      return 'in_progress';
    }
    this.rows.set(params.eventId, {
      status: 'processing',
      receivedAt,
      leaseExpiresAt: now.getTime() + params.leaseMs,
      problemAt: row?.problemAt ?? (params.source === 'search' ? now.toISOString() : null),
      recoveredPurchaseAt: null,
    });
    return 'claimed';
  }

  async complete(eventId: string, details: { recoveredPurchase?: boolean } = {}): Promise<void> {
    this.patch(eventId, {
      status: 'processed',
      leaseExpiresAt: null,
      ...(details.recoveredPurchase ? { recoveredPurchaseAt: this.now().toISOString() } : {}),
    });
  }

  async release(eventId: string): Promise<void> {
    this.patch(eventId, {
      status: 'failed',
      leaseExpiresAt: null,
      problemAt: this.now().toISOString(),
    });
  }

  async getMany(eventIds: string[]): Promise<Map<string, WebhookEventRecord>> {
    return new Map(
      eventIds.flatMap((id) => {
        const row = this.rows.get(id);
        return row ? [[id, row] as const] : [];
      })
    );
  }

  async getLastReceivedAt(): Promise<string | null> {
    return (
      [...this.rows.values()]
        .flatMap(({ receivedAt }) => receivedAt ?? [])
        .sort()
        .at(-1) ?? null
    );
  }

  async countProblemsSince(sinceIso: string): Promise<number> {
    return this.count((row) => (row.problemAt ?? '') >= sinceIso);
  }

  async countRecoveredPurchasesSince(sinceIso: string): Promise<number> {
    return this.count((row) => (row.recoveredPurchaseAt ?? '') >= sinceIso);
  }

  private count(matches: (row: Row) => boolean): number {
    return [...this.rows.values()].filter(matches).length;
  }

  private patch(eventId: string, change: Partial<Row>): void {
    const row = this.rows.get(eventId);
    if (row) this.rows.set(eventId, { ...row, ...change });
  }
}
