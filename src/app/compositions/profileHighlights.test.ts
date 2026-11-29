import { describe, expect, it } from 'vitest';
import { isTodayAtPlace, splitToday } from './profileHighlights';

const JERI = 'America/Fortaleza';

describe('hoje no calendário do lugar (D37)', () => {
  it('23:30 em Lisboa: o passeio das 22:00 em Jeri ainda é hoje, mesmo já sendo amanhã em UTC', () => {
    const now = new Date('2026-11-28T23:30:00Z');
    expect(isTodayAtPlace({ startsAt: '2026-11-29T01:00:00Z', timeZone: JERI }, now)).toBe(true);
    expect(isTodayAtPlace({ startsAt: '2026-11-29T12:00:00Z', timeZone: JERI }, now)).toBe(false);
  });

  it('sem fuso do lugar usa o da plataforma (Brasília)', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    expect(isTodayAtPlace({ startsAt: '2026-11-29T02:30:00Z' }, now)).toBe(true);
    expect(isTodayAtPlace({ startsAt: '2026-11-29T03:30:00Z' }, now)).toBe(false);
  });

  it('separa os de hoje dos que ficam para depois', () => {
    const now = new Date('2026-11-28T15:00:00Z');
    const entries = [
      { startsAt: '2026-11-28T23:00:00Z', timeZone: JERI },
      { startsAt: '2026-11-30T12:00:00Z', timeZone: JERI },
      { startsAt: '2026-12-05T12:00:00Z', timeZone: JERI },
    ];
    expect(splitToday(entries, now)).toEqual({ today: 1, later: 2 });
    expect(splitToday([], now)).toEqual({ today: 0, later: 0 });
  });
});
