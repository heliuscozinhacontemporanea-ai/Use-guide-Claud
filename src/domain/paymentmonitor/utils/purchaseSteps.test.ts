import { describe, expect, it } from 'vitest';
import { allPurchases, biggestDrop, purchaseStepRows, wholePercent } from './purchaseSteps';

describe('compras por etapa (D57)', () => {
  it('conta quantas pararam antes de cada etapa e o percentual da etapa anterior', () => {
    const rows = purchaseStepRows({ chosen: 412, reserved: 268, paymentOpened: 231, paid: 187 });
    expect(rows.map(({ drop }) => drop && [drop.count, drop.from, drop.percent])).toEqual([
      null,
      [144, 412, 35],
      [37, 268, 14],
      [44, 231, 19],
    ]);
    expect(biggestDrop(rows)).toEqual({ step: 'reserved', count: 144, from: 412, percent: 35 });
  });

  it('etapa maior do que a anterior não vira desistência negativa', () => {
    const rows = purchaseStepRows({ chosen: 2, reserved: 3, paymentOpened: 3, paid: 4 });
    expect(rows.map(({ drop }) => drop?.count)).toEqual([undefined, 0, 0, 0]);
    expect(biggestDrop(rows)).toBeNull();
  });

  it('o percentual só é 0 sem ninguém e só é 100 com todas', () => {
    expect([
      wholePercent(1, 1000),
      wholePercent(999, 1000),
      wholePercent(0, 10),
      wholePercent(12, 10),
      wholePercent(1, 0),
    ]).toEqual([1, 99, 0, 100, 0]);
  });

  it('soma ingressos e reservas', () => {
    const one = { chosen: 1, reserved: 2, paymentOpened: 3, paid: 4 };
    expect(allPurchases({ tickets: one, bookings: one })).toEqual({
      chosen: 2,
      reserved: 4,
      paymentOpened: 6,
      paid: 8,
    });
  });
});
