import type { PaymentStatus, PaymentTransaction } from './paymentGatewayPort';

export interface TransactionRecord {
  id: string;
  userId: string | null;
  referenceType?: string;
  referenceId?: string | null;
  providerPaymentId?: string | null;
  accountKey?: string | null;
  amount: number | null;
  amountMinor?: number | null;
  platformFeeMinor?: number | null;
  paymentMethod: string | null;
  status: string | null;
  createdAt: unknown;
  updatedAt: unknown;
  paymentDetail?: Record<string, unknown>;
}

export interface TransactionRepositoryPort {
  /** `canReplace` recebe a situação gravada, na mesma transação da escrita: dois avisos podem chegar juntos. */
  updateTransactionStatus(
    transactionId: string,
    status: string,
    canReplace: (current: string) => boolean,
    statusDetail?: string
  ): Promise<boolean>;
  /** Valor da forma de pagar escolhida, gravado antes de confirmar a cobrança. */
  updateTransactionAmount(transactionId: string, amountMinor: number): Promise<void>;
  getTransaction(transactionId: string): Promise<TransactionRecord | null>;
  getTransactionByIdempotencyKey(idempotencyKey: string): Promise<TransactionRecord | null>;
  saveTransactionRecord(record: {
    transactionId: string;
    idempotencyKey: string;
    userId: string;
    referenceType: string;
    referenceId: string;
    providerPaymentId: string;
    accountKey?: string;
    amountMinor: number;
    platformFeeMinor: number;
    paymentMethod: string;
    status: PaymentStatus | string;
    paymentResult?: Record<string, unknown>;
  }): Promise<PaymentTransaction>;
}
