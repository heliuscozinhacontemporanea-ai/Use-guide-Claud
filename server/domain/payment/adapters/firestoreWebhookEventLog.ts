import type { DocumentData } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type {
  WebhookEventClaimResult,
  WebhookEventLogPort,
  WebhookEventRecord,
  WebhookEventSource,
} from '../ports/webhookEventLogPort';

const EVENTS = 'stripeWebhookEvents';

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

function toRecord(data: DocumentData): WebhookEventRecord {
  return {
    status: data.status,
    receivedAt: text(data.receivedAt),
    leaseExpiresAt: typeof data.leaseExpiresAt === 'number' ? data.leaseExpiresAt : null,
  };
}

/** `stripeWebhookEvents/{id do aviso}`: coleção só de backend, sem o conteúdo do aviso (§10.3). */
export class FirestoreWebhookEventLog implements WebhookEventLogPort {
  async claim(params: {
    eventId: string;
    eventType: string;
    leaseMs: number;
    source: WebhookEventSource;
  }): Promise<WebhookEventClaimResult> {
    const ref = this.ref(params.eventId);
    return adminDb.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      const nowMs = Date.now();
      const now = new Date(nowMs).toISOString();
      const data = snapshot.data() ?? {};
      const delivered = params.source === 'delivery' ? { receivedAt: now } : {};
      if (data.status === 'processed') {
        // A entrega que chega depois da busca é o sinal de que o Stripe voltou a avisar.
        if (params.source === 'delivery') tx.set(ref, delivered, { merge: true });
        return 'already_processed';
      }
      if (
        data.status === 'processing' &&
        typeof data.leaseExpiresAt === 'number' &&
        data.leaseExpiresAt > nowMs
      ) {
        return 'in_progress';
      }
      tx.set(
        ref,
        {
          eventId: params.eventId,
          eventType: params.eventType,
          status: 'processing',
          leaseExpiresAt: nowMs + params.leaseMs,
          attempts: (typeof data.attempts === 'number' ? data.attempts : 0) + 1,
          updatedAt: now,
          ...delivered,
          // Encontrado só pela busca: conta como aviso que faltou, uma vez.
          ...(params.source === 'search' && !data.problemAt ? { problemAt: now } : {}),
        },
        { merge: true }
      );
      return 'claimed';
    });
  }

  async complete(eventId: string, details: { recoveredPurchase?: boolean } = {}): Promise<void> {
    const now = new Date().toISOString();
    await this.ref(eventId).set(
      {
        status: 'processed',
        processedAt: now,
        updatedAt: now,
        leaseExpiresAt: null,
        ...(details.recoveredPurchase ? { recoveredPurchaseAt: now } : {}),
      },
      { merge: true }
    );
  }

  async release(eventId: string, errorMessage: string): Promise<void> {
    const now = new Date().toISOString();
    await this.ref(eventId).set(
      {
        status: 'failed',
        lastError: errorMessage.slice(0, 500),
        problemAt: now,
        updatedAt: now,
        leaseExpiresAt: null,
      },
      { merge: true }
    );
  }

  async getMany(eventIds: string[]): Promise<Map<string, WebhookEventRecord>> {
    if (eventIds.length === 0) return new Map();
    const snapshots = await adminDb.getAll(...eventIds.map((id) => this.ref(id)));
    return new Map(
      snapshots.flatMap((snapshot) => {
        const data = snapshot.data();
        return data ? [[snapshot.id, toRecord(data)] as const] : [];
      })
    );
  }

  async getLastReceivedAt(): Promise<string | null> {
    const snapshot = await adminDb.collection(EVENTS).orderBy('receivedAt', 'desc').limit(1).get();
    return text(snapshot.docs[0]?.data().receivedAt);
  }

  countProblemsSince(sinceIso: string): Promise<number> {
    return this.countSince('problemAt', sinceIso);
  }

  countRecoveredPurchasesSince(sinceIso: string): Promise<number> {
    return this.countSince('recoveredPurchaseAt', sinceIso);
  }

  private async countSince(
    field: 'problemAt' | 'recoveredPurchaseAt',
    sinceIso: string
  ): Promise<number> {
    const snapshot = await adminDb.collection(EVENTS).where(field, '>=', sinceIso).count().get();
    return snapshot.data().count;
  }

  private ref(eventId: string) {
    return adminDb.collection(EVENTS).doc(eventId);
  }
}
