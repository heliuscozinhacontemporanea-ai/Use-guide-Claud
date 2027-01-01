import type { EmailMessage, PurchaseEmailEntry } from '../types/emailTypes';

export interface EmailSenderPort {
  /** Se há como enviar neste ambiente; sem configuração, a fila espera. */
  isConfigured(): boolean;
  send(message: EmailMessage): Promise<void>;
}

/** Fila dos e-mails (outbox, AGENTS.md §5.6). A entrada enviada fica guardada para não repetir o e-mail. */
export interface EmailOutboxPort {
  enqueue(entry: Omit<PurchaseEmailEntry, 'attempts' | 'createdAt'>, now: Date): Promise<boolean>;
  claimDue(now: Date, limit: number, leaseMs: number): Promise<PurchaseEmailEntry[]>;
  /** Terminou, com ou sem envio; some sozinha depois do prazo de guarda. */
  finish(id: string, outcome: 'sent' | 'skipped' | 'failed', now: Date): Promise<void>;
  retryLater(id: string, attempts: number, notBefore: Date): Promise<void>;
  /** Quando o e-mail saiu; `null` se não saiu. */
  sentAt(id: string): Promise<string | null>;
  deleteAllForUser(uid: string): Promise<void>;
}
