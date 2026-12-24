import { EmailRejectedError } from '../errors/emailErrors';
import type { EmailOutboxPort, EmailSenderPort } from '../ports/emailPorts';
import type { EmailMessage, PurchaseEmailEntry } from '../types/emailTypes';

const MINUTE_MS = 60_000;
const BATCH = 50;
const LEASE_MS = 5 * MINUTE_MS;
// Espera 2, 4, 8… minutos entre tentativas: uma queda de até 8 horas do provedor não perde o e-mail.
const MAX_ATTEMPTS = 9;
const MAX_AGE_MS = 3 * 24 * 60 * MINUTE_MS;

export interface EmailDispatchResult {
  sent: number;
  skipped: number;
  failed: number;
}

/** Tira os e-mails da fila; `compose` devolve `null` quando a compra já não pede o e-mail. */
export class EmailDispatchService {
  constructor(
    private readonly outbox: EmailOutboxPort,
    private readonly sender: EmailSenderPort
  ) {}

  async dispatch(
    now: Date,
    compose: (entry: PurchaseEmailEntry) => Promise<Omit<EmailMessage, 'idempotencyKey'> | null>
  ): Promise<EmailDispatchResult> {
    const result: EmailDispatchResult = { sent: 0, skipped: 0, failed: 0 };
    if (!this.sender.isConfigured()) return result;
    for (const entry of await this.outbox.claimDue(now, BATCH, LEASE_MS)) {
      const outcome = await this.deliver(entry, now, compose);
      result[outcome] += 1;
    }
    return result;
  }

  private async deliver(
    entry: PurchaseEmailEntry,
    now: Date,
    compose: (entry: PurchaseEmailEntry) => Promise<Omit<EmailMessage, 'idempotencyKey'> | null>
  ): Promise<keyof EmailDispatchResult> {
    // Parado há dias (envio desligado), o e-mail da compra já não ajuda e confunde.
    const tooOld = now.getTime() - new Date(entry.createdAt).getTime() > MAX_AGE_MS;
    try {
      const message = tooOld ? null : await compose(entry);
      if (!message) {
        await this.outbox.finish(entry.id, 'skipped', now);
        return 'skipped';
      }
      await this.sender.send({ ...message, idempotencyKey: entry.id });
      await this.outbox.finish(entry.id, 'sent', now);
      return 'sent';
    } catch (error) {
      const attempts = entry.attempts + 1;
      const giveUp = error instanceof EmailRejectedError || attempts >= MAX_ATTEMPTS;
      console.error({ domain: 'notifications', operation: 'email.dispatch' }, 'e-mail não saiu', {
        entryId: entry.id,
        attempts,
        giveUp,
        error: error instanceof Error ? error.message : 'unknown',
      });
      if (giveUp) await this.outbox.finish(entry.id, 'failed', now);
      else {
        const wait = MINUTE_MS * 2 ** attempts;
        await this.outbox.retryLater(entry.id, attempts, new Date(now.getTime() + wait));
      }
      return 'failed';
    }
  }
}
