import {
  openPaymentCheckCaseUseCase,
  settlePaymentCheckCaseUseCase,
} from '../../../domain/casework';
import type { ProviderPayment } from '../../../domain/payment';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import {
  expectedProviderFeeMinor,
  PAYMENT_VARIANTS,
  type PaymentVariant,
  platformFeeConfigOrNull,
} from '../../../shared/kernel/platformFees';

/** O Stripe arredonda cada parte da tarifa: até 2 centavos por pagamento não são diferença. */
const ROUNDING_MINOR = 2;

const subjectOf = (variant: PaymentVariant) =>
  ({
    type: 'system',
    id: `stripe_fee_${variant}`,
    code: '',
    title: 'Stripe',
    startsAt: null,
    timeZone: null,
    city: null,
  }) as const;

/**
 * A taxa de transação cobre a tarifa do Stripe (D57): se ele passar a cobrar diferente da configuração, o
 * app perde dinheiro ou cobra a mais do comprador. Um caso por forma de pagar, que termina sozinho quando
 * a tarifa volta a bater. Devolve quantos casos abriu.
 */
export async function checkProviderFees(payments: ProviderPayment[]): Promise<number> {
  const rates = platformFeeConfigOrNull()?.transaction;
  const fees = payments.flatMap(({ fee }) => (fee ? [fee] : []));
  if (!rates || fees.length === 0) return 0;
  let openedCases = 0;
  for (const variant of PAYMENT_VARIANTS) {
    const paid = fees.filter((fee) => fee.variant === variant);
    if (paid.length === 0) continue;
    const chargedMinor = paid.reduce((sum, fee) => sum + fee.chargedMinor, 0);
    const expectedMinor = paid.reduce(
      (sum, fee) => sum + expectedProviderFeeMinor(fee.amountMinor, variant, rates),
      0
    );
    const subject = subjectOf(variant);
    const differenceMinor = Math.abs(chargedMinor - expectedMinor);
    if (differenceMinor <= paid.length * ROUNDING_MINOR) {
      await settlePaymentCheckCaseUseCase('stripe_fees', subject, subject.id, 'stripe_fees_match');
      continue;
    }
    const { opened } = await openPaymentCheckCaseUseCase({
      topic: 'stripe_fees',
      subject,
      linkId: subject.id,
      cause: {
        code: `stripe_fee_${variant}`,
        facts: { amountMinor: differenceMinor, chargedMinor, expectedMinor, payments: paid.length },
      },
      relatedUids: [],
      locale: DEFAULT_LOCALE,
    });
    if (opened) openedCases += 1;
  }
  return openedCases;
}
