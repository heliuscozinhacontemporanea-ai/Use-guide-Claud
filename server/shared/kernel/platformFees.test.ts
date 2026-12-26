import { describe, expect, it } from 'vitest';
import {
  expectedProviderFeeMinor,
  isBelowAbsorbMinimum,
  type PaymentVariant,
  PlatformFeeConfigError,
  paymentQuotesOf,
  resolvePlatformFeeConfig,
  saleFeesOf,
  transactionFeeMinor,
  unitServiceFeeMinor,
} from './platformFees';
import { FEE_ENV, TEST_FEES } from '../../test/fees';

const reais = (value: number) => Math.round(value * 100);

describe('configuração das taxas (D57)', () => {
  it('lê centavos e pontos-base', () => {
    expect(resolvePlatformFeeConfig(FEE_ENV)).toEqual(TEST_FEES);
  });

  it('sem configuração ou com valor inválido, falha em vez de cobrar uma taxa padrão', () => {
    expect(() => resolvePlatformFeeConfig({})).toThrow(PlatformFeeConfigError);
    for (const name of Object.keys(FEE_ENV)) {
      for (const bad of ['', '12.5', '15%', '-1', '999999']) {
        expect(() => resolvePlatformFeeConfig({ ...FEE_ENV, [name]: bad })).toThrow(name);
      }
    }
  });
});

describe('taxa de serviço por unidade', () => {
  it('R$ 5,00 até R$ 49,99; percentual a partir de R$ 50,00; grátis sem taxa', () => {
    for (const [price, tickets, services] of [
      [0, 0, 0],
      [0.01, 5, 5],
      [49.99, 5, 5],
      [50, 5, 7.5],
      [100, 10, 15],
      [350, 35, 52.5],
    ] as const) {
      expect(unitServiceFeeMinor(reais(price), 'tickets', TEST_FEES)).toBe(reais(tickets));
      expect(unitServiceFeeMinor(reais(price), 'services', TEST_FEES)).toBe(reais(services));
    }
  });

  it('arredonda o percentual para baixo', () => {
    expect(unitServiceFeeMinor(5009, 'tickets', TEST_FEES)).toBe(500);
    expect(unitServiceFeeMinor(5009, 'services', TEST_FEES)).toBe(751);
  });

  it('soma por unidade e vai para quem paga', () => {
    const units = [10_000, 10_000, 3_000];
    expect(saleFeesOf(units, { family: 'tickets', mode: 'pass_to_buyer' }, TEST_FEES)).toEqual({
      serviceFeeMinor: 2_500,
      platformFeeMinor: 0,
    });
    expect(saleFeesOf(units, { family: 'tickets', mode: 'absorb' }, TEST_FEES)).toEqual({
      serviceFeeMinor: 0,
      platformFeeMinor: 2_500,
    });
  });

  it('com cupom forte, a taxa absorvida para no preço: o parceiro não fica devendo', () => {
    expect(saleFeesOf([100], { family: 'tickets', mode: 'absorb' }, TEST_FEES)).toEqual({
      serviceFeeMinor: 0,
      platformFeeMinor: 100,
    });
  });

  it('absorver exige preço de R$ 10,00 ou mais; grátis e taxa do comprador não têm mínimo', () => {
    expect(isBelowAbsorbMinimum(999, 'absorb', TEST_FEES)).toBe(true);
    expect(isBelowAbsorbMinimum(1_000, 'absorb', TEST_FEES)).toBe(false);
    expect(isBelowAbsorbMinimum(0, 'absorb', TEST_FEES)).toBe(false);
    expect(isBelowAbsorbMinimum(999, 'pass_to_buyer', TEST_FEES)).toBe(false);
  });
});

describe('taxa de transação', () => {
  // Tabela aprovada em 2026-12-26 (docs/arquitetura/propostas/taxas-e-detalhes.md §3).
  it.each([
    [15, 15.19, 16.03],
    [35, 35.43, 36.87],
    [55, 55.67, 57.7],
    [110, 111.33, 114.98],
    [45, 45.55, 47.28],
    [138, 139.67, 144.15],
    [402.5, 407.35, 419.64],
    [100, 101.21, 104.57],
  ])('base de R$ %d: R$ %d no Pix e R$ %d no cartão', (base, pix, card) => {
    const quotes = paymentQuotesOf(reais(base), TEST_FEES.transaction);
    expect(quotes.pix.totalMinor).toBe(reais(pix));
    expect(quotes.card.totalMinor).toBe(reais(card));
  });

  it('cartão de fora do Brasil custa mais 2%', () => {
    expect(paymentQuotesOf(22_000, TEST_FEES.transaction)).toEqual({
      pix: { transactionFeeMinor: 265, totalMinor: 22_265 },
      card: { transactionFeeMinor: 955, totalMinor: 22_955 },
      foreign_card: { transactionFeeMinor: 1_444, totalMinor: 23_444 },
    });
  });

  it('cobre a tarifa do Stripe sem passar mais de um centavo', () => {
    const stripeFee: Record<PaymentVariant, (total: number) => number> = {
      pix: (total) => Math.round(total * 0.0119),
      card: (total) => Math.round(total * 0.0399 + 39),
      foreign_card: (total) => Math.round(total * 0.0599 + 39),
    };
    for (let base = 1; base < 200_000; base += 37) {
      for (const variant of ['pix', 'card', 'foreign_card'] as const) {
        const fee = transactionFeeMinor(base, variant, TEST_FEES.transaction);
        const charged = stripeFee[variant](base + fee);
        expect(fee - charged).toBeGreaterThanOrEqual(0);
        expect(fee - charged).toBeLessThanOrEqual(1);
      }
    }
  });

  it('tarifa esperada de um pagamento feito, como o Stripe a cobra', () => {
    // Valores cobrados de verdade no modo de teste do Stripe.
    const expected = (total: number, variant: PaymentVariant) =>
      expectedProviderFeeMinor(total, variant, TEST_FEES.transaction);
    expect(expected(22_955, 'pix')).toBe(273);
    expect(expected(8_300, 'pix')).toBe(99);
    expect(expected(22_955, 'card')).toBe(955);
    expect(expected(12_000, 'card')).toBe(518);
    expect(expected(23_444, 'foreign_card')).toBe(1_443);
  });

  it('compra grátis não tem taxa de transação', () => {
    expect(transactionFeeMinor(0, 'card', TEST_FEES.transaction)).toBe(0);
  });
});
