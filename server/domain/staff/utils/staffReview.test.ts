import { describe, expect, it } from 'vitest';
import {
  endOfPlatformDay,
  isGrantCurrent,
  isInReviewCycle,
  nextReviewCycle,
  openReviewCycle,
  reviewLapseAt,
  temporaryEndsAt,
} from './staffReview';

// Brasília é UTC−3 o ano todo desde 2019: 00h00 de Brasília = 03h00 UTC.
const MARCH = {
  id: '2027-03',
  opensAt: '2027-03-01T03:00:00.000Z',
  closesAt: '2027-03-15T02:59:59.999Z',
};

describe('calendário da revisão (D45)', () => {
  it('abre em 1º de março às 00h00 e termina dia 14 às 23h59, de Brasília', () => {
    expect(openReviewCycle(new Date('2027-03-12T15:00:00Z'))).toEqual(MARCH);
    expect(openReviewCycle(new Date('2027-03-01T02:59:59Z'))).toBeNull();
    expect(openReviewCycle(new Date('2027-03-01T03:00:00Z'))).toEqual(MARCH);
    expect(openReviewCycle(new Date('2027-03-15T02:59:59Z'))).toEqual(MARCH);
    expect(openReviewCycle(new Date('2027-03-15T03:00:00Z'))).toBeNull();
  });

  it('a próxima depois de março é junho, e depois de dezembro, março do ano seguinte', () => {
    expect(nextReviewCycle(new Date('2027-03-12T15:00:00Z')).id).toBe('2027-06');
    expect(nextReviewCycle(new Date('2027-12-20T15:00:00Z')).id).toBe('2028-03');
    expect(nextReviewCycle(new Date('2027-01-05T15:00:00Z')).opensAt).toBe(
      '2027-03-01T03:00:00.000Z'
    );
  });

  it('o fim do dia é o último milissegundo do dia em Brasília', () => {
    expect(endOfPlatformDay('2027-03-31')).toBe('2027-04-01T02:59:59.999Z');
    expect(endOfPlatformDay('2027-12-31')).toBe('2028-01-01T02:59:59.999Z');
  });
});

describe('quem entra na revisão', () => {
  it('entra com 30 dias ou mais na abertura; com menos, fica para a próxima', () => {
    const base = { endsAt: null, reviewedAt: null };
    expect(isInReviewCycle({ ...base, since: '2027-01-30T03:00:00.000Z' }, MARCH)).toBe(true);
    expect(isInReviewCycle({ ...base, since: '2027-01-30T03:00:00.001Z' }, MARCH)).toBe(false);
  });

  it('a temporária que termina antes do fim da revisão fica de fora', () => {
    const since = '2026-12-08T12:00:00.000Z';
    const ends = (day: string) => ({ since, reviewedAt: null, endsAt: endOfPlatformDay(day) });
    expect(isInReviewCycle(ends('2027-03-14'), MARCH)).toBe(false);
    expect(isInReviewCycle(ends('2027-03-15'), MARCH)).toBe(true);
  });
});

describe('fim por revisão não feita', () => {
  const grant = { since: '2026-12-08T12:00:00.000Z', endsAt: null, reviewedAt: null };

  it('vale durante a revisão e termina no fim dela, sem ninguém manter', () => {
    expect(isGrantCurrent(grant, new Date('2027-03-15T02:59:59.999Z'))).toBe(true);
    expect(isGrantCurrent(grant, new Date('2027-03-15T03:00:00.000Z'))).toBe(false);
    expect(reviewLapseAt(grant, new Date('2027-05-01T00:00:00Z'))).toBe(MARCH.closesAt);
  });

  it('mantida em março, vale até o fim da revisão de junho', () => {
    const kept = { ...grant, reviewedAt: '2027-03-09T13:00:00.000Z' };
    expect(isGrantCurrent(kept, new Date('2027-06-14T20:00:00Z'))).toBe(true);
    expect(reviewLapseAt(kept, new Date('2027-07-01T00:00:00Z'))).toBe('2027-06-15T02:59:59.999Z');
  });

  it('mantida antes de a revisão abrir não conta para ela', () => {
    const early = { ...grant, reviewedAt: '2027-02-28T12:00:00.000Z' };
    expect(isGrantCurrent(early, new Date('2027-03-20T00:00:00Z'))).toBe(false);
  });

  it('quem entrou há menos de 30 dias passa pela revisão sem perder o acesso', () => {
    const recent = { ...grant, since: '2027-02-20T12:00:00.000Z' };
    expect(isGrantCurrent(recent, new Date('2027-04-01T00:00:00Z'))).toBe(true);
  });

  it('o temporário termina às 23h59 do último dia', () => {
    const temp = {
      ...grant,
      since: '2027-03-12T13:00:00.000Z',
      endsAt: endOfPlatformDay('2027-03-31'),
    };
    expect(isGrantCurrent(temp, new Date('2027-04-01T02:59:59.999Z'))).toBe(true);
    expect(isGrantCurrent(temp, new Date('2027-04-01T03:00:00.000Z'))).toBe(false);
  });
});

describe('último dia do acesso temporário', () => {
  // Sexta, 12 de março de 2027, 22h de Brasília (já sábado em UTC).
  const now = new Date('2027-03-13T01:00:00Z');

  it('vai de amanhã até 180 dias, contados no dia de Brasília', () => {
    expect(temporaryEndsAt('2027-03-13', now)).toBe('2027-03-14T02:59:59.999Z');
    expect(temporaryEndsAt('2027-09-08', now)).toBe('2027-09-09T02:59:59.999Z');
    expect(temporaryEndsAt('2027-03-12', now)).toBeNull();
    expect(temporaryEndsAt('2027-09-09', now)).toBeNull();
  });

  it('recusa dia que não existe ou fora do formato', () => {
    expect(temporaryEndsAt('2027-02-30', now)).toBeNull();
    expect(temporaryEndsAt('31/03/2027', now)).toBeNull();
  });
});
