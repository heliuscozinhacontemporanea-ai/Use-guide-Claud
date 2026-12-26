import { describe, expect, it } from 'vitest';
import * as frontend from '../../../src/shared/utils/platformFees';
import { PIX_MAX_DAYS_BEFORE_SERVICE } from '../../domain/payment/utils/payoutRules';
import { TEST_FEES } from '../../test/fees';
import * as backend from './platformFees';

const PRICES = [0, 1, 499, 500, 999, 1_000, 3_000, 4_999, 5_000, 5_001, 8_333, 10_000, 35_000];
const FAMILIES = ['tickets', 'services'] as const;

describe('paridade das taxas frontend × backend (D57)', () => {
  it('mesma taxa de serviço e mesmo mínimo para o parceiro assumir', () => {
    for (const price of PRICES) {
      for (const family of FAMILIES) {
        expect(frontend.unitServiceFeeMinor(price, family, TEST_FEES)).toBe(
          backend.unitServiceFeeMinor(price, family, TEST_FEES)
        );
      }
      for (const mode of backend.SERVICE_FEE_MODES) {
        expect(frontend.isBelowAbsorbMinimum(price, mode, TEST_FEES)).toBe(
          backend.isBelowAbsorbMinimum(price, mode, TEST_FEES)
        );
      }
    }
  });

  it('mesma taxa de transação e mesmo total em cada forma de pagar', () => {
    for (const price of PRICES.filter((minor) => minor > 0)) {
      const quotes = backend.paymentQuotesOf(price, TEST_FEES.transaction);
      for (const variant of backend.PAYMENT_VARIANTS) {
        expect(frontend.transactionFeeMinor(price, variant, TEST_FEES.transaction)).toBe(
          quotes[variant].transactionFeeMinor
        );
      }
      const [pix, card] = frontend.methodPricesOf(
        { priceMinor: price, serviceFeeMinor: 0 },
        TEST_FEES,
        ['pix', 'card']
      );
      expect([pix?.totalMinor, card?.totalMinor]).toEqual([
        quotes.pix.totalMinor,
        quotes.card.totalMinor,
      ]);
    }
  });

  it('mesmo limite de dias para o Pix', () => {
    expect(frontend.PIX_MAX_DAYS_BEFORE_SERVICE).toBe(PIX_MAX_DAYS_BEFORE_SERVICE);
  });
});
