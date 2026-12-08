import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import type { Translate } from '../../../shared/i18n/translate';
import { formatStaffDeadline } from './formatStaffDeadline';
import { formatStaffShortDate } from './staffDates';
import { joinStaffList, staffMemberName, staffScopeText } from './staffText';

let t: Translate;
// 8 de dezembro de 2026, 10:00 em Brasília.
const NOW = new Date('2026-12-08T13:00:00.000Z');

describe('textos da equipe', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    t = consoleI18n.getFixedT('pt-BR');
  });

  it('lista com o "e" do idioma', () => {
    expect(joinStaffList(['o termo', 'a LGPD', 'as contas'], 'pt-BR')).toBe(
      'o termo, a LGPD e as contas'
    );
    expect(joinStaffList(['the agreement', 'the LGPD'], 'en')).toBe('the agreement and the LGPD');
  });

  it('escopo vazio vale para todos; destinos pelo nome', () => {
    expect(staffScopeText({ queues: [], locales: [], destinations: [] }, t, 'pt-BR')).toBe(
      'todos os idiomas · todos os destinos'
    );
    expect(
      staffScopeText({ queues: [], locales: ['pt-BR'], destinations: ['prea'] }, t, 'pt-BR')
    ).toBe('pt-BR · Preá');
  });

  it('sem nome, a pessoa saiu da equipe', () => {
    expect(staffMemberName({ displayName: null }, t)).toBe('pessoa que saiu da equipe');
  });
});

describe('formatStaffDeadline', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    t = consoleI18n.getFixedT('pt-BR');
  });

  it('minutos, horas, amanhã e a data, no dia de Brasília', () => {
    expect(formatStaffDeadline('2026-12-08T13:40:00.000Z', t, 'pt-BR', NOW)).toBe('em 40 min');
    expect(formatStaffDeadline('2026-12-08T16:30:00.000Z', t, 'pt-BR', NOW)).toBe('em 3 h');
    expect(formatStaffDeadline('2026-12-09T20:00:00.000Z', t, 'pt-BR', NOW)).toBe('amanhã');
    expect(formatStaffDeadline('2026-12-11T12:00:00.000Z', t, 'pt-BR', NOW)).toBe('11 de dez.');
  });

  it('a data leva o ano só quando é de outro ano (EQ2, EQ10c)', () => {
    expect(formatStaffShortDate('2026-03-02T12:00:00.000Z', 'pt-BR', NOW)).toBe('2 de mar.');
    expect(formatStaffShortDate('2027-01-02T12:00:00.000Z', 'pt-BR', NOW)).toBe(
      '2 de jan. de 2027'
    );
    // 31/12 às 23h em Brasília já é 1º de janeiro em UTC: o ano é o de Brasília.
    expect(
      formatStaffShortDate(
        '2027-01-01T02:00:00.000Z',
        'pt-BR',
        new Date('2026-12-31T12:00:00.000Z')
      )
    ).toBe('31 de dez.');
  });

  it('o que está para vencer em segundos ainda mostra 1 min', () => {
    expect(formatStaffDeadline('2026-12-08T13:00:10.000Z', t, 'pt-BR', NOW)).toBe('em 1 min');
  });
});
