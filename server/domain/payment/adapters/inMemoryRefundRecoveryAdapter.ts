import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type { RefundRecovery } from '../types/refundRecovery';

/** Usado só por testes (AGENTS.md §2.2 item 7). */
export class InMemoryRefundRecoveryAdapter implements RefundRecoveryRepositoryPort {
  readonly rows = new Map<string, RefundRecovery>();

  async get(id: string): Promise<RefundRecovery | null> {
    return this.rows.get(id) ?? null;
  }

  async upsert(
    id: string,
    change: (current: RefundRecovery | null) => RefundRecovery | null
  ): Promise<RefundRecovery | null> {
    const current = this.rows.get(id) ?? null;
    const next = change(current);
    if (next) this.rows.set(id, next);
    return next ?? current;
  }

  async listByRecipient(recipientUid: string, limit: number): Promise<RefundRecovery[]> {
    return [...this.rows.values()]
      .filter((row) => row.recipientUid === recipientUid)
      .sort((a, b) => b.failedAt.localeCompare(a.failedAt))
      .slice(0, limit);
  }

  async listByPayment(paymentIntentId: string, limit: number): Promise<RefundRecovery[]> {
    return [...this.rows.values()]
      .filter((row) => row.paymentIntentId === paymentIntentId)
      .slice(0, limit);
  }

  async isTransactionCodeUsed(transactionCode: string, exceptId: string): Promise<boolean> {
    return [...this.rows.values()].some(
      (row) => row.id !== exceptId && row.payment?.transactionCode === transactionCode
    );
  }

  async listKeysToErase(nowIso: string, limit: number): Promise<RefundRecovery[]> {
    return [...this.rows.values()]
      .filter((row) => row.eraseKeyAt !== null && row.eraseKeyAt <= nowIso)
      .slice(0, limit);
  }
}
