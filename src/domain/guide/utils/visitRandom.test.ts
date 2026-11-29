import { describe, expect, it } from 'vitest';
import { listSeed, newVisitSeed, seededRandom } from './visitRandom';

describe('sorteio da visita (D11)', () => {
  it('mesma semente gera a mesma sequência, entre 0 e 1', () => {
    const a = seededRandom(123);
    const b = seededRandom(123);
    const values = Array.from({ length: 5 }, () => a());
    expect(Array.from({ length: 5 }, () => b())).toEqual(values);
    for (const value of values) expect(value).toBeGreaterThanOrEqual(0);
    for (const value of values) expect(value).toBeLessThan(1);
  });

  it('cada lista da mesma visita tem a sua semente, e a visita seguinte muda', () => {
    expect(listSeed(7, 'experiences')).not.toBe(listSeed(7, 'services'));
    expect(listSeed(7, 'experiences')).toBe(listSeed(7, 'experiences'));
    const seeds = new Set(Array.from({ length: 20 }, () => newVisitSeed()));
    expect(seeds.size).toBeGreaterThan(15);
  });
});
