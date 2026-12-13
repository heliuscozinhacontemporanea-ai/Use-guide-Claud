import { describe, expect, it } from 'vitest';
import * as server from '../../../../server/domain/staff/utils/staffReview';
import {
  isInReviewCycle,
  isTemporaryEndValid,
  openReviewCycle,
  reviewCycleFor,
  STAFF_REVIEW_DAYS,
  STAFF_REVIEW_MIN_AGE_DAYS,
  STAFF_REVIEW_MONTHS,
  STAFF_TEMPORARY_MAX_DAYS,
  temporaryEndRange,
} from './staffReviewCycle';

// Datas em volta da abertura e do fim, na virada do ano e no horário de Brasília (UTC−3).
const MOMENTS = [
  '2027-02-28T23:59:00.000-03:00',
  '2027-03-01T00:00:00.000-03:00',
  '2027-03-12T10:00:00.000-03:00',
  '2027-03-14T23:59:59.999-03:00',
  '2027-03-15T00:00:00.000-03:00',
  '2027-05-31T12:00:00.000-03:00',
  '2027-12-14T23:00:00.000-03:00',
  '2027-12-31T22:00:00.000-03:00',
].map((iso) => new Date(iso));

describe('revisão de acessos: o console faz as mesmas contas do servidor (D45)', () => {
  it('usa os mesmos meses, prazos e limites', () => {
    expect([...STAFF_REVIEW_MONTHS]).toEqual([...server.STAFF_REVIEW_MONTHS]);
    expect(STAFF_REVIEW_DAYS).toBe(server.STAFF_REVIEW_DAYS);
    expect(STAFF_REVIEW_MIN_AGE_DAYS).toBe(server.STAFF_REVIEW_MIN_AGE_DAYS);
    expect(STAFF_TEMPORARY_MAX_DAYS).toBe(server.STAFF_TEMPORARY_MAX_DAYS);
  });

  it.each(MOMENTS)('a revisão aberta em %s é a mesma', (now) => {
    expect(openReviewCycle(now)).toEqual(server.openReviewCycle(now));
  });

  it.each(MOMENTS)('o "Até" aceita os mesmos dias em %s', (now) => {
    const { min, max } = temporaryEndRange(now);
    for (const day of [min, max, server.addDaysToDayKey(min, -1), server.addDaysToDayKey(max, 1)]) {
      expect(isTemporaryEndValid(day, now)).toBe(server.temporaryEndsAt(day, now) !== null);
    }
    expect(isTemporaryEndValid('2027-02-30', now)).toBe(false);
  });

  it('decide igual quem entra na revisão de março de 2027', () => {
    const cycle = server.openReviewCycle(new Date('2027-03-12T10:00:00.000-03:00'));
    if (!cycle) throw new Error('a revisão de março deveria estar aberta');
    const grants = [
      { since: '2027-01-30T03:00:00.000Z', endsAt: null, reviewedAt: null },
      { since: '2027-01-30T03:00:01.000Z', endsAt: null, reviewedAt: null },
      { since: '2026-12-08T13:00:00.000Z', endsAt: '2027-03-15T02:59:59.999Z', reviewedAt: null },
      { since: '2026-12-08T13:00:00.000Z', endsAt: '2027-03-31T02:59:59.999Z', reviewedAt: null },
    ];
    for (const grant of grants) {
      expect(isInReviewCycle(grant, cycle)).toBe(server.isInReviewCycle(grant, cycle));
    }
  });
});

describe('reviewCycleFor', () => {
  const now = new Date('2027-03-12T10:00:00.000-03:00');

  it('a revisão aberta, para quem entra nela', () => {
    const grant = { since: '2026-12-08T13:00:00.000Z', endsAt: null, reviewedAt: null };
    expect(reviewCycleFor(grant, now)?.id).toBe('2027-03');
  });

  it('a de junho, para quem entrou há menos de 30 dias', () => {
    const grant = { since: '2027-03-01T13:00:00.000Z', endsAt: null, reviewedAt: null };
    expect(reviewCycleFor(grant, now)?.id).toBe('2027-06');
  });

  it('nenhuma, para o temporário que acaba antes da próxima', () => {
    const grant = {
      since: '2027-03-12T13:00:00.000Z',
      endsAt: '2027-03-31T02:59:59.999Z',
      reviewedAt: null,
    };
    expect(reviewCycleFor(grant, now)).toBeNull();
  });
});
