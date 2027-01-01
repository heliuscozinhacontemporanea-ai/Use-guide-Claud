import type { DisputeRepositoryPort } from '../ports/disputeRepositoryPort';
import type { PaymentDispute } from '../types/paymentDispute';

/** Usado só por testes (AGENTS.md §2.2 item 7). */
export class InMemoryDisputeAdapter implements DisputeRepositoryPort {
  readonly rows = new Map<string, PaymentDispute>();

  async get(id: string): Promise<PaymentDispute | null> {
    return this.rows.get(id) ?? null;
  }

  async upsert(
    id: string,
    change: (current: PaymentDispute | null) => PaymentDispute | null
  ): Promise<PaymentDispute | null> {
    const current = this.rows.get(id) ?? null;
    const next = change(current);
    if (next) this.rows.set(id, next);
    return next ?? current;
  }

  async listByBuyer(buyerUid: string, limit: number): Promise<PaymentDispute[]> {
    return this.newest((row) => row.buyerUid === buyerUid, limit);
  }

  async listBySeller(sellerUid: string, limit: number): Promise<PaymentDispute[]> {
    return this.newest((row) => row.sellerUid === sellerUid, limit);
  }

  async listByPayment(paymentIntentId: string, limit: number): Promise<PaymentDispute[]> {
    return this.newest((row) => row.paymentIntentId === paymentIntentId, limit);
  }

  async listOverdueReplies(nowIso: string, limit: number): Promise<PaymentDispute[]> {
    return [...this.rows.values()]
      .filter((row) => row.status === 'deciding' && row.partnerReplyDueAt <= nowIso)
      .slice(0, limit);
  }

  private newest(matches: (row: PaymentDispute) => boolean, limit: number): PaymentDispute[] {
    return [...this.rows.values()]
      .filter(matches)
      .sort((a, b) => b.openedAt.localeCompare(a.openedAt))
      .slice(0, limit);
  }
}
