import { afterEach, describe, expect, it, vi } from 'vitest';
import { chartDayLabel } from './chartDayLabel';

afterEach(() => vi.unstubAllEnvs());

describe('chartDayLabel', () => {
  it.each([
    ['pt-BR', '03/12'],
    ['en', 'Dec 3'],
    ['fr', '3 déc.'],
  ])('em %s, mostra %s', (locale, label) => {
    expect(chartDayLabel('2026-12-03', locale)).toBe(label);
  });

  it.each(['America/Los_Angeles', 'Pacific/Auckland'])('não troca o dia em %s', (timeZone) => {
    vi.stubEnv('TZ', timeZone);
    expect(chartDayLabel('2026-12-03', 'pt-BR')).toBe('03/12');
  });
});
