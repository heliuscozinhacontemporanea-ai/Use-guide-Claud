import { describe, expect, it } from 'vitest';
import { TEST_FEES } from '../../../test/fees';
import type { BookableOffer } from '../types/bookingTypes';
import { HOURLY_PRICE_OPTION_ID } from '../types/fleetTypes';
import { assertAbsorbMinimum } from './offerRules';

const pricing = (...options: Array<[string, number]>): BookableOffer['pricing'] => ({
  currency: 'BRL',
  priceOptions: options.map(([id, unitAmountMinor]) => ({
    id,
    label: { 'pt-BR': id },
    unitAmountMinor,
  })),
});

describe('assertAbsorbMinimum (D57)', () => {
  it('o parceiro só assume a taxa em preço a partir de R$ 10,00', () => {
    const check = (minor: number) => () =>
      assertAbsorbMinimum('absorb', { pricing: pricing(['adulto', minor]) }, TEST_FEES);
    expect(check(1000)).not.toThrow();
    expect(check(999)).toThrow(expect.objectContaining({ code: 'ABSORB_PRICE_TOO_LOW' }));
  });

  it('por hora, vale o mínimo de horas: é o menor valor que alguém paga', () => {
    const hourly = (minHours: number) => () =>
      assertAbsorbMinimum(
        'absorb',
        {
          pricing: pricing([HOURLY_PRICE_OPTION_ID, 600]),
          fleet: { custom: { mode: 'hours', minHours } } as BookableOffer['fleet'],
        },
        TEST_FEES
      );
    expect(hourly(2)).not.toThrow();
    expect(hourly(1)).toThrow(expect.objectContaining({ code: 'ABSORB_PRICE_TOO_LOW' }));
  });

  it('taxa do comprador não depende da tabela; assumir sem a tabela é recusado', () => {
    const offer = { pricing: pricing(['adulto', 100]) };
    expect(() => assertAbsorbMinimum('pass_to_buyer', offer, null)).not.toThrow();
    expect(() => assertAbsorbMinimum('absorb', offer, null)).toThrow(
      expect.objectContaining({ code: 'SERVICE_UNAVAILABLE' })
    );
  });
});
