import type { PaymentAccountRecord } from '../types/paymentAccount';

export interface PaymentAccountRepositoryPort {
  get(accountKey: string): Promise<PaymentAccountRecord | null>;
  getByStripeAccountId(stripeAccountId: string): Promise<PaymentAccountRecord | null>;
  listByOwner(ownerUid: string): Promise<PaymentAccountRecord[]>;
  /** Contas com prazo para enviar algo ao Stripe, do mais próximo. */
  listWithDeadline(limit: number): Promise<PaymentAccountRecord[]>;
  /** Contas conferidas há mais tempo no Stripe. */
  listStalest(limit: number): Promise<PaymentAccountRecord[]>;
  save(record: PaymentAccountRecord): Promise<void>;
  /** Lê, aplica a mudança e grava na mesma transação; `null` deixa como está. */
  update(
    accountKey: string,
    change: (current: PaymentAccountRecord) => PaymentAccountRecord | null
  ): Promise<PaymentAccountRecord | null>;
}
