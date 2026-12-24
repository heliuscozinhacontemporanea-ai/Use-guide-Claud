import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookingSummary, PublicFleetDay } from '../../types/bookings';

const m = vi.hoisted(() => ({ offers: vi.fn(), slots: vi.fn(), day: vi.fn() }));
vi.mock('./listPublishedOffersForItemUseCase', () => ({
  listPublishedOffersForItemUseCase: m.offers,
}));
vi.mock('./listAvailableSlotsUseCase', () => ({ listAvailableSlotsUseCase: m.slots }));
vi.mock('./getPublicFleetDayUseCase', () => ({ getPublicFleetDayUseCase: m.day }));

import { checkBookingResumeUseCase } from './checkBookingResumeUseCase';

const startsAt = '2027-01-09T11:00:00.000Z';
const booking = (over: object = {}) =>
  ({
    id: 'bk1',
    offerId: 'of1',
    slotId: 's1',
    guideItemId: 'it1',
    kind: 'tour',
    lines: [
      { priceOptionId: 'adult', quantity: 2, unitAmountMinor: 100 },
      { priceOptionId: 'child', quantity: 1, unitAmountMinor: 50 },
    ],
    offer: { startsAt, durationMinutes: 240 },
    ...over,
  }) as unknown as BookingSummary;
const slot = (available: number) => ({ id: 's1', startsAt, available });

const priceOptions = [
  { id: 'p1', label: { 'pt-BR': '4 h' }, unitAmountMinor: 30000 },
  { id: 'hourly', label: { 'pt-BR': '1 h' }, unitAmountMinor: 8000 },
];
const rental = {
  id: 'of1',
  kind: 'rental',
  timeZone: 'America/Fortaleza',
  pricing: { currency: 'BRL', priceOptions },
  fleet: { fixed: [], custom: null },
};
const day = (available: number): PublicFleetDay =>
  ({
    date: '2027-01-09',
    vehicles: 3,
    busy: [],
    fixed: [{ id: 'p1', startsAt, endsAt: '2027-01-09T15:00:00.000Z', available }],
    custom: { mode: 'hours', minHours: 2, earliestStartsAt: startsAt },
  }) as unknown as PublicFleetDay;

describe('continuar uma reserva (D56)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.offers.mockResolvedValue([{ id: 'of1', kind: 'tour' }]);
  });

  it('com lugar para todos, devolve o mesmo horário e as mesmas quantidades', async () => {
    m.slots.mockResolvedValue([slot(3)]);
    await expect(checkBookingResumeUseCase(booking())).resolves.toEqual({
      state: 'open',
      choice: { slot: slot(3), quantities: { adult: 2, child: 1 } },
    });
    expect(m.slots).toHaveBeenCalledWith('of1', startsAt, '2027-01-09T11:01:00.000Z');
  });

  it('separa sem vaga de vaga que não dá para todos', async () => {
    m.slots.mockResolvedValue([slot(2)]);
    await expect(checkBookingResumeUseCase(booking())).resolves.toEqual({ state: 'tooFew' });
    m.slots.mockResolvedValue([slot(0)]);
    await expect(checkBookingResumeUseCase(booking())).resolves.toEqual({ state: 'soldOut' });
    m.slots.mockResolvedValue([]);
    await expect(checkBookingResumeUseCase(booking())).resolves.toEqual({ state: 'soldOut' });
  });

  it('oferta fora do ar: não há o que continuar', async () => {
    m.offers.mockResolvedValue([]);
    await expect(checkBookingResumeUseCase(booking())).resolves.toEqual({ state: 'soldOut' });
  });

  it('aluguel: o período ou o horário com as horas volta, pelo dia do lugar', async () => {
    m.offers.mockResolvedValue([rental]);
    m.day.mockResolvedValue(day(2));
    const line = (priceOptionId: string) => [{ priceOptionId, quantity: 2, unitAmountMinor: 1 }];
    await expect(
      checkBookingResumeUseCase(booking({ kind: 'rental', slotId: '', lines: line('p1') }))
    ).resolves.toEqual({
      state: 'open',
      choice: {
        date: '2027-01-09',
        selection: { mode: 'fixed', periodId: 'p1' },
        vehicles: 2,
      },
    });
    expect(m.day).toHaveBeenCalledWith('of1', '2027-01-09');
    await expect(
      checkBookingResumeUseCase(booking({ kind: 'rental', slotId: '', lines: line('hourly') }))
    ).resolves.toMatchObject({
      choice: { selection: { mode: 'custom', startsAt, hours: 4 } },
    });
    m.day.mockResolvedValue(day(1));
    await expect(
      checkBookingResumeUseCase(booking({ kind: 'rental', slotId: '', lines: line('p1') }))
    ).resolves.toEqual({ state: 'tooFew' });
  });
});
