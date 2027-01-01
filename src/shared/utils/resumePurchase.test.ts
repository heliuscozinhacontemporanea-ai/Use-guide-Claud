import { describe, expect, it } from 'vitest';
import { type LeftPurchase, resumableIds } from './resumePurchase';

const NOW = new Date('2026-12-24T12:00:00.000Z');
const left = (over: Partial<LeftPurchase> = {}): LeftPurchase => ({
  id: 'a',
  listingId: 'ev-1',
  createdAt: '2026-12-24T10:00:00.000Z',
  serviceStartsAt: '2027-01-03T22:00:00.000Z',
  expired: true,
  expiresAt: '2026-12-24T10:10:00.000Z',
  ...over,
});
const ids = (...purchases: LeftPurchase[]) => [...resumableIds(purchases, NOW)];

describe('compra que ainda pode ser continuada (D56)', () => {
  it('fica por 24 h depois do prazo de pagar', () => {
    expect(ids(left())).toEqual(['a']);
    expect(ids(left({ expiresAt: '2026-12-23T12:01:00.000Z' }))).toEqual(['a']);
    expect(ids(left({ expiresAt: '2026-12-23T12:00:00.000Z' }))).toEqual([]);
    // Reserva vencida perde o prazo gravado: vale a hora da compra.
    expect(ids(left({ expiresAt: null }))).toEqual(['a']);
    expect(ids(left({ expiresAt: null, createdAt: '2026-12-23T11:00:00.000Z' }))).toEqual([]);
  });

  it('some se o serviço já começou ou se a compra não venceu', () => {
    expect(ids(left({ serviceStartsAt: '2026-12-24T11:00:00.000Z' }))).toEqual([]);
    expect(ids(left({ expired: false }))).toEqual([]);
  });

  it('só a mais nova de cada anúncio; uma compra feita depois tira a antiga', () => {
    const newer = left({ id: 'b', createdAt: '2026-12-24T11:00:00.000Z' });
    expect(ids(newer, left())).toEqual(['b']);
    expect(ids(left(), { ...newer, expired: false })).toEqual([]);
    expect(ids(left(), { ...newer, listingId: 'ev-2', expired: false })).toEqual(['a']);
  });
});
