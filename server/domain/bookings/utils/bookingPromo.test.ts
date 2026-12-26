import { describe, expect, it, vi } from 'vitest';

vi.mock('../../promotions', async () => {
  const { computePromoDiscount } = await vi.importActual<
    typeof import('../../promotions/utils/computePromoDiscount')
  >('../../promotions/utils/computePromoDiscount');
  return {
    computePromoDiscount,
    getPromoCodeForCheckoutUseCase: vi.fn(),
    reservePromoUseUseCase: vi.fn().mockResolvedValue('red_1'),
    releasePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
  };
});

import { releasePromoUseUseCase, reservePromoUseUseCase } from '../../promotions';
import { priceBookingLines } from './bookingPricing';
import { bookingPromoDiscounts, withBookingPromoUse } from './bookingPromo';
import { TEST_FEES } from '../../../test/fees';

const FEES = TEST_FEES;
const OFFER = {
  kind: 'tour' as const,
  serviceFeeMode: 'pass_to_buyer' as const,
  maxParticipantsPerBooking: 8,
  pricing: {
    currency: 'BRL' as const,
    priceOptions: [
      { id: 'adulto', label: { 'pt-BR': 'Adulto' }, unitAmountMinor: 10000 },
      { id: 'crianca', label: { 'pt-BR': 'Criança' }, unitAmountMinor: 5000 },
      { id: 'diaria', label: { 'pt-BR': 'Diária' }, unitAmountMinor: 20000 },
    ],
  },
};
const PEOPLE = [
  { priceOptionId: 'adulto', quantity: 2 },
  { priceOptionId: 'crianca', quantity: 1 },
];
const VEHICLES = [{ priceOptionId: 'diaria', quantity: 3 }];

function promo(overrides: object) {
  return {
    promo: {
      type: 'percentage',
      percentage: 10,
      valueMinor: null,
      maxTicketsPerOrder: null,
      ...overrides,
    },
    optionIds: null,
  } as never;
}

const price = (lines: typeof PEOPLE, applied: Parameters<typeof bookingPromoDiscounts>[0]) =>
  priceBookingLines(OFFER, lines, FEES, bookingPromoDiscounts(applied));

describe('cupom na reserva', () => {
  it('sem cupom, o preço fica como está', () => {
    expect(bookingPromoDiscounts(null)).toBeUndefined();
  });

  it('porcentagem por pessoa; a taxa de cada uma sai do preço com desconto (D57)', () => {
    // 2 × 90,00 com 15% e 1 × 45,00, que com o desconto passa para a taxa fixa.
    expect(price(PEOPLE, promo({}))).toMatchObject({
      subtotalMinor: 25000,
      discountMinor: 2500,
      serviceFeeMinor: 3200,
      platformFeeMinor: 0,
      totalMinor: 25700,
    });
  });

  it('aluguel: valor fixo uma vez sobre o total do período, nunca acima de 90%', () => {
    expect(
      price(VEHICLES, promo({ type: 'fixed', percentage: null, valueMinor: 5000 }))
    ).toMatchObject({ discountMinor: 5000, subtotalMinor: 60000 });
    expect(
      price(VEHICLES, promo({ type: 'fixed', percentage: null, valueMinor: 999_999 }))
    ).toMatchObject({ discountMinor: 54000, subtotalMinor: 60000 });
  });

  it('guarda o uso antes de criar e devolve se a reserva falhar', async () => {
    await expect(
      withBookingPromoUse({ promoId: 'pc1', buyerUid: 'b' }, async (use) => use)
    ).resolves.toEqual({ promoCodeId: 'pc1', promoRedemptionId: 'red_1' });
    expect(reservePromoUseUseCase).toHaveBeenCalledWith('pc1', 'b');
    await expect(
      withBookingPromoUse({ promoId: 'pc1', buyerUid: 'b' }, async () => {
        throw new Error('sem vaga');
      })
    ).rejects.toThrow('sem vaga');
    expect(releasePromoUseUseCase).toHaveBeenCalledWith('red_1');
  });
});
