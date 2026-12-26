import type { PaymentVariant } from '../../../shared/kernel/platformFees';
import type {
  ChargeAttempt,
  ChargeAttemptStatus,
  ConfirmPaymentInput,
  PaymentGatewayPort,
} from '../ports/paymentGatewayPort';
import type { TransactionRepositoryPort } from '../ports/transactionRepositoryPort';

export interface ChargePurchaseInput {
  paymentIntentId: string;
  /** Total com a taxa de transação da forma escolhida. */
  amountMinor: number;
  method: ConfirmPaymentInput['method'];
  returnUrl: string;
  /** Uma por toque em "Pagar": repetir o mesmo pedido não cobra de novo (AGENTS.md §8.5). */
  attemptKey: string;
}

const FINISHED: Partial<Record<string, ChargeAttemptStatus>> = {
  succeeded: 'succeeded',
  processing: 'processing',
  canceled: 'canceled',
};

/** Cobra uma compra pela forma de pagar escolhida, sempre na mesma cobrança do Stripe (D52, D57). */
export class PurchaseChargeService {
  constructor(
    private readonly gateway: Pick<
      PaymentGatewayPort,
      'retrievePaymentIntent' | 'readCardCountry' | 'changePaymentAmount' | 'confirmPayment'
    >,
    private readonly transactions: Pick<TransactionRepositoryPort, 'updateTransactionAmount'>
  ) {}

  /** Cartão emitido fora do Brasil custa mais no Stripe; sem o país, vale a tarifa do cartão daqui. */
  async cardVariantOf(confirmationTokenId: string): Promise<PaymentVariant> {
    const country = await this.gateway.readCardCountry(confirmationTokenId);
    return country && country !== 'BR' ? 'foreign_card' : 'card';
  }

  async charge(input: ChargePurchaseInput): Promise<ChargeAttempt> {
    const { paymentIntentId, amountMinor, method, attemptKey } = input;
    const current = await this.gateway.retrievePaymentIntent(paymentIntentId);
    const finished = FINISHED[current.status];
    if (finished) return { status: finished, clientSecret: null, declineCode: null };

    // QR já aberto: outro invalidaria o código que a pessoa pode ter copiado para o banco.
    const samePix =
      method.type === 'pix' &&
      current.status === 'requires_action' &&
      current.paymentMethodType === 'pix' &&
      current.amountMinor === amountMinor;
    if (samePix) {
      return {
        status: 'requires_action',
        clientSecret: current.clientSecret,
        declineCode: null,
      };
    }

    if (current.amountMinor !== amountMinor) {
      await this.gateway.changePaymentAmount({
        paymentIntentId,
        amountMinor,
        idempotencyKey: `amount_${paymentIntentId}_${attemptKey}`,
      });
      await this.transactions.updateTransactionAmount(paymentIntentId, amountMinor);
    }
    return this.gateway.confirmPayment({
      paymentIntentId,
      method,
      returnUrl: input.returnUrl,
      idempotencyKey: `pay_${paymentIntentId}_${attemptKey}`,
    });
  }
}
