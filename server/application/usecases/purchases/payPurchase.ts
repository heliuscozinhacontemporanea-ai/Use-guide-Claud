import {
  type ChargeAttempt,
  chargePurchaseUseCase,
  PaymentDomainError,
  readCardVariantUseCase,
} from '../../../domain/payment';
import { type PaymentVariant, paymentQuotesOf } from '../../../shared/kernel/platformFees';
import { loadPurchaseFees, type PayableAmount, purchaseQuotesOf } from './purchaseQuotes';

/** O toque em "Pagar": a forma escolhida e o total que a pessoa viu. */
export interface PayPurchaseInput {
  method: { type: 'pix' } | { type: 'card'; confirmationTokenId: string };
  acceptedTotalMinor: number;
  attemptKey: string;
}

export type PayPurchaseResult =
  /** Nada foi cobrado: o total é maior do que o que a pessoa viu e precisa do "sim" dela. */
  | {
      outcome: 'total_changed';
      foreignCard: boolean;
      transactionFeeMinor: number;
      totalMinor: number;
    }
  | ({ outcome: 'submitted'; paymentIntentId: string } & ChargeAttempt);

/**
 * Cobra pela forma escolhida, com a conta refeita aqui (AGENTS.md §8.5). Um total maior do que o aceito,
 * como no cartão de fora do Brasil, volta para a pessoa confirmar; um menor é cobrado direto (D57).
 */
export async function payPurchase(
  purchase: PayableAmount & { paymentIntentId: string | undefined; returnUrl: string },
  input: PayPurchaseInput
): Promise<PayPurchaseResult> {
  const { paymentIntentId, returnUrl } = purchase;
  if (!paymentIntentId) {
    throw new PaymentDomainError('PAYMENT_NOT_STARTED', 'Abra o pagamento de novo.', 409);
  }
  if (input.method.type === 'pix' && !purchaseQuotesOf(purchase).pix) {
    throw new PaymentDomainError(
      'PIX_UNAVAILABLE',
      'O Pix não está disponível para esta compra. Pague com cartão.',
      422
    );
  }
  const variant: PaymentVariant =
    input.method.type === 'pix'
      ? 'pix'
      : await readCardVariantUseCase(input.method.confirmationTokenId);
  const quote = paymentQuotesOf(purchase.baseMinor, loadPurchaseFees().transaction)[variant];
  if (quote.totalMinor > input.acceptedTotalMinor) {
    return { outcome: 'total_changed', foreignCard: variant === 'foreign_card', ...quote };
  }
  const attempt = await chargePurchaseUseCase({
    paymentIntentId,
    amountMinor: quote.totalMinor,
    method: input.method,
    returnUrl,
    attemptKey: input.attemptKey,
  });
  return { outcome: 'submitted', paymentIntentId, ...attempt };
}
