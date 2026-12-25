import type { PaymentDispute } from '../types/paymentDispute';

export interface DisputeRepositoryPort {
  get(id: string): Promise<PaymentDispute | null>;
  /** Lê, aplica a mudança e grava na mesma transação; `change` devolve `null` para deixar como está. */
  upsert(
    id: string,
    change: (current: PaymentDispute | null) => PaymentDispute | null
  ): Promise<PaymentDispute | null>;
  listByBuyer(buyerUid: string, limit: number): Promise<PaymentDispute[]>;
  listBySeller(sellerUid: string, limit: number): Promise<PaymentDispute[]>;
  listByPayment(paymentIntentId: string, limit: number): Promise<PaymentDispute[]>;
  /** À espera do parceiro com o prazo dele vencido. */
  listOverdueReplies(nowIso: string, limit: number): Promise<PaymentDispute[]>;
}
