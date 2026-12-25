import { describe, expect, it } from 'vitest';
import { compareLots } from './compareLots';

const lot = (id: string, sortOrder: number, priceMinor: number, createdAt: string) => ({
  id,
  sortOrder,
  priceMinor,
  createdAt,
});

describe('compareLots', () => {
  it('segue a ordem do cadastro; no empate, o menor preço e depois o criado antes', () => {
    const lots = [
      lot('camarote', 1, 1000, '2026-01-01T00:00:00.000Z'),
      lot('pista', 0, 5000, '2026-01-01T00:00:00.000Z'),
      lot('meia-2', 0, 2500, '2026-01-03T00:00:00.000Z'),
      lot('meia-1', 0, 2500, '2026-01-02T00:00:00.000Z'),
    ];
    const expected = ['meia-1', 'meia-2', 'pista', 'camarote'];
    expect([...lots].sort(compareLots).map(({ id }) => id)).toEqual(expected);
    expect(
      [...lots]
        .reverse()
        .sort(compareLots)
        .map(({ id }) => id)
    ).toEqual(expected);
  });
});
