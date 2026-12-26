import type { RefundRecovery } from '../types/refundRecovery';

export interface RefundRecoveryRepositoryPort {
  get(id: string): Promise<RefundRecovery | null>;
  /**
   * Lê, aplica a mudança e grava na mesma transação. `change` recebe `null` quando ainda não existe e devolve
   * `null` para deixar como está.
   */
  upsert(
    id: string,
    change: (current: RefundRecovery | null) => RefundRecovery | null
  ): Promise<RefundRecovery | null>;
  listByRecipient(recipientUid: string, limit: number): Promise<RefundRecovery[]>;
  listByPayment(paymentIntentId: string, limit: number): Promise<RefundRecovery[]>;
  /** Código de comprovante já anotado em outro reembolso. */
  isTransactionCodeUsed(transactionCode: string, exceptId: string): Promise<boolean>;
  /** Chaves Pix com `eraseKeyAt` até `nowIso`. */
  listKeysToErase(nowIso: string, limit: number): Promise<RefundRecovery[]>;
}
