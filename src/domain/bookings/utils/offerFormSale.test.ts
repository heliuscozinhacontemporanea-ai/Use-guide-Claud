import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { emptyOfferFormValues, offerFormToFields } from './offerFormMapping';
import { offerFormFeeSale, offerFormPrices, offerNetUnit } from './offerFormSale';

describe('quanto o parceiro recebe, no editor de oferta (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('a taxa é a de ingressos só na entrada de atração', () => {
    expect(offerFormFeeSale({ kind: 'private_entry', serviceFeeMode: 'absorb' })).toEqual({
      family: 'tickets',
      mode: 'absorb',
    });
    for (const kind of ['tour', 'rental', 'transfer'] as const) {
      expect(offerFormFeeSale({ kind, serviceFeeMode: 'pass_to_buyer' }).family).toBe('services');
    }
  });

  it('a unidade segue o que a oferta vende', () => {
    expect(offerNetUnit({ kind: 'private_entry', sellingUnit: 'person' })).toBe('entry');
    expect(offerNetUnit({ kind: 'tour', sellingUnit: 'person' })).toBe('person');
    expect(offerNetUnit({ kind: 'tour', sellingUnit: 'group' })).toBe('group');
    expect(offerNetUnit({ kind: 'rental', sellingUnit: 'group' })).toBe('vehicle');
    expect(offerNetUnit({ kind: 'transfer', sellingUnit: 'group' })).toBe('vehicle');
  });

  it('preço vazio fica de fora da conta', () => {
    const values = {
      ...emptyOfferFormValues('tour'),
      priceOptions: [
        { id: 'adult', label: 'Adulto', amount: '120,00' },
        { id: 'child', label: 'Criança', amount: '' },
      ],
    };
    expect(offerFormPrices(values, i18n.t)).toEqual([
      { id: 'adult', name: 'Adulto', priceMinor: 12_000 },
    ]);
  });

  it('por hora, a conta usa o mínimo de horas: a taxa é uma por veículo', () => {
    const values = {
      ...emptyOfferFormValues('rental'),
      periods: [{ id: 'p1', start: '08:00', hours: 4, mins: 0, amount: '300' }],
      hourlyEnabled: true,
      minHours: 2,
      hourlyAmount: '80',
    };
    expect(offerFormPrices(values, i18n.t).map(({ priceMinor }) => priceMinor)).toEqual([
      30_000, 16_000,
    ]);
  });

  it('o pedido leva quem paga a taxa e a descrição no idioma da tela', () => {
    const fields = offerFormToFields(
      {
        ...emptyOfferFormValues('tour'),
        title: 'Tour',
        description: ' Lagoa Azul ',
        serviceFeeMode: 'absorb',
        priceOptions: [{ id: 'adult', label: 'Adulto', amount: '120' }],
      },
      'fr'
    );
    expect(fields).toMatchObject({
      serviceFeeMode: 'absorb',
      description: { locale: 'fr', text: 'Lagoa Azul' },
    });
  });
});
