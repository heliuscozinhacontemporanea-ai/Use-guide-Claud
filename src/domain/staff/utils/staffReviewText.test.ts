import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import type { Translate } from '../../../shared/i18n/translate';
import {
  formatReviewCloseDay,
  formatReviewMonth,
  reviewCounts,
  reviewEndsWhen,
} from './staffReviewText';

// Revisão de março de 2027: termina domingo, 14, às 23h59 de Brasília (02:59 UTC do dia 15).
const CLOSES_AT = '2027-03-15T02:59:59.999Z';
const OPENS_AT = '2027-03-01T03:00:00.000Z';

let t: Translate;
beforeAll(async () => {
  await consoleI18nReady;
  await consoleI18n.changeLanguage('pt-BR');
  t = consoleI18n.t.bind(consoleI18n) as Translate;
});

describe('textos da revisão de acessos (D45)', () => {
  it('mês com letra maiúscula e o último dia por extenso, nos três idiomas', () => {
    expect(formatReviewMonth(OPENS_AT, 'pt-BR')).toBe('Março de 2027');
    expect(formatReviewMonth(OPENS_AT, 'fr')).toBe('Mars 2027');
    expect(formatReviewCloseDay(CLOSES_AT, 'pt-BR')).toBe('domingo, 14 de mar.');
    expect(formatReviewCloseDay(CLOSES_AT, 'fr')).toBe('dimanche 14 mars');
  });

  it.each([
    ['2027-03-14T23:00:00.000-03:00', 'hoje', true],
    ['2027-03-13T08:00:00.000-03:00', 'amanhã', true],
    ['2027-03-12T10:00:00.000-03:00', 'em 2 dias', true],
    ['2027-03-11T10:00:00.000-03:00', 'em 3 dias', false],
    ['2027-03-02T10:00:00.000-03:00', 'em 14 de mar.', false],
  ])('em %s, termina "%s" (destaque: %s)', (now, text, urgent) => {
    expect(reviewEndsWhen(CLOSES_AT, t, 'pt-BR', new Date(now))).toEqual({ text, urgent });
  });

  it('conta pelo dia de Brasília, não pelo do aparelho: 23h de sábado ainda é "amanhã"', () => {
    const now = new Date('2027-03-13T23:30:00.000-03:00');
    expect(reviewEndsWhen(CLOSES_AT, t, 'pt-BR', now).text).toBe('amanhã');
  });

  it('feitas, total e quanto falta', () => {
    const item = (kept: boolean) => ({ kept }) as never;
    expect(reviewCounts([item(true), item(false), item(false)])).toEqual({
      done: 1,
      total: 3,
      left: 2,
    });
  });
});
