import { describe, expect, it } from 'vitest';
import { cancellationStepsOf } from './cancellationSteps';

const START = '2027-01-07T20:00:00.000Z';
const PURCHASE = '2026-12-24T19:44:00.000Z';
const steps = (overrides: Partial<Parameters<typeof cancellationStepsOf>[0]> = {}) =>
  cancellationStepsOf({
    family: 'event',
    policy: 'flexible',
    purchasedAt: PURCHASE,
    startsAt: START,
    now: new Date('2026-12-25T12:00:00.000Z'),
    paidMinor: 20_000,
    feesMinor: 2_265,
    ...overrides,
  });

describe('cancellationStepsOf (D57, "Se você cancelar")', () => {
  it('ingresso flexível: 7 dias com tudo de volta, depois só o preço até 24 h antes', () => {
    expect(steps()).toEqual([
      { until: '2026-12-31T19:44:00.000Z', refundMinor: 22_265, returns: 'all', percent: 100 },
      { until: '2027-01-06T20:00:00.000Z', refundMinor: 20_000, returns: 'price', percent: 100 },
    ]);
  });

  it('passeio moderado: tudo, depois metade do preço', () => {
    expect(steps({ family: 'booking', policy: 'moderate' })).toMatchObject([
      { returns: 'all' },
      { returns: 'price', until: '2027-01-02T20:00:00.000Z' },
      { returns: 'part', percent: 50, refundMinor: 10_000, until: '2027-01-06T20:00:00.000Z' },
    ]);
  });

  it('translado: as taxas voltam junto, na mesma parte (Código Civil art. 740)', () => {
    expect(steps({ family: 'transfer', policy: 'transfer_flexible' })).toEqual([
      { until: '2027-01-06T20:00:00.000Z', refundMinor: 22_265, returns: 'all', percent: 100 },
    ]);
    expect(steps({ family: 'transfer', policy: 'transfer_standard' })).toMatchObject([
      { returns: 'all' },
      { returns: 'part', percent: 95, refundMinor: 21_152 },
    ]);
  });

  it('sem taxas, arrependimento e política com o mesmo valor viram um prazo só', () => {
    expect(steps({ feesMinor: 0 })).toEqual([
      { until: '2027-01-06T20:00:00.000Z', refundMinor: 20_000, returns: 'all', percent: 100 },
    ]);
  });

  it('data mudou: tudo volta por 7 dias, mesmo sem reembolso na política', () => {
    expect(
      steps({
        policy: 'none',
        purchasedAt: '2026-11-01T12:00:00.000Z',
        rescheduledAt: '2026-12-24T12:00:00.000Z',
      })
    ).toEqual([
      { until: '2026-12-31T12:00:00.000Z', refundMinor: 22_265, returns: 'all', percent: 100 },
    ]);
  });

  it('nada volta: sem reembolso fora do arrependimento, compra grátis ou serviço que já começou', () => {
    expect(steps({ policy: 'none', purchasedAt: '2026-11-01T12:00:00.000Z' })).toEqual([]);
    expect(steps({ paidMinor: 0, feesMinor: 0 })).toEqual([]);
    expect(steps({ now: new Date(START) })).toEqual([]);
  });
});
