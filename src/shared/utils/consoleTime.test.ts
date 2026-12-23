import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Translate } from '../i18n/translate';
import { formatConsoleWhen } from './consoleTime';

// Tradução de mentira: devolve a chave e os valores, para conferir qual texto seria usado.
const t = ((key: string, options?: Record<string, unknown>) =>
  `${key}${options ? JSON.stringify(options) : ''}`) as unknown as Translate;

/** O aparelho no fuso dado, em minutos a oeste de UTC (como `getTimezoneOffset`). */
const deviceOffset = (minutesWest: number) =>
  vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(minutesWest);

// 8 de dezembro de 2026, 10:00 em Brasília (UTC−3).
const NOW = new Date('2026-12-08T13:00:00.000Z');

describe('formatConsoleWhen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hoje e ontem com a hora de Brasília', () => {
    deviceOffset(180);
    expect(formatConsoleWhen('2026-12-08T12:02:00.000Z', t, 'pt-BR', NOW)).toBe(
      'time.todayAt{"time":"09:02"}'
    );
    expect(formatConsoleWhen('2026-12-07T21:40:00.000Z', t, 'pt-BR', NOW)).toBe(
      'time.yesterdayAt{"time":"18:40"}'
    );
  });

  it('o dia vira à meia-noite de Brasília, não à de UTC', () => {
    deviceOffset(180);
    // 02:30 UTC do dia 8 ainda é 23:30 do dia 7 em Brasília.
    expect(formatConsoleWhen('2026-12-08T02:30:00.000Z', t, 'pt-BR', NOW)).toBe(
      'time.yesterdayAt{"time":"23:30"}'
    );
  });

  it('amanhã com a hora: é o prazo que alguém tem de cumprir', () => {
    deviceOffset(180);
    expect(formatConsoleWhen('2026-12-09T21:00:00.000Z', t, 'pt-BR', NOW)).toBe(
      'time.tomorrowAt{"time":"18:00"}'
    );
    expect(formatConsoleWhen('2026-12-10T21:00:00.000Z', t, 'pt-BR', NOW)).toBe('10 de dez.');
  });

  it('antes de ontem, só o dia', () => {
    deviceOffset(180);
    expect(formatConsoleWhen('2026-12-03T15:00:00.000Z', t, 'pt-BR', NOW)).toBe('3 de dez.');
    expect(formatConsoleWhen('2026-12-03T15:00:00.000Z', t, 'fr', NOW)).toBe('3 déc.');
  });

  it('quem está em outro fuso vê "(Brasília)" junto da hora', () => {
    deviceOffset(0);
    expect(formatConsoleWhen('2026-12-08T12:02:00.000Z', t, 'pt-BR', NOW)).toBe(
      'time.todayAt{"time":"09:02"} common.brasilia'
    );
  });
});
