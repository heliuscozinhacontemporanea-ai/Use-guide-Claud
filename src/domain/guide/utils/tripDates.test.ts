import { describe, expect, it } from 'vitest';
import { formatTripRange, isValidTripRange, todayInDestination } from './tripDates';

describe('datas da viagem (D37 item 16)', () => {
  it('hoje é o do Ceará, não o da máquina', () => {
    // 01:30 UTC ainda é o dia anterior em Fortaleza (UTC−3).
    expect(todayInDestination(new Date('2026-12-12T01:30:00Z'))).toBe('2026-12-11');
  });

  it('saída depois da chegada e chegada a partir de hoje', () => {
    expect(isValidTripRange('2026-12-12', '2026-12-16', '2026-11-28')).toBe(true);
    expect(isValidTripRange('2026-12-16', '2026-12-12', '2026-11-28')).toBe(false);
    expect(isValidTripRange('2026-11-01', '2026-11-03', '2026-11-28')).toBe(false);
    expect(isValidTripRange('', '2026-11-03', '2026-11-28')).toBe(false);
  });

  it('intervalo curto no idioma ativo', () => {
    expect(formatTripRange('2026-12-12', '2026-12-16', 'pt-BR')).toMatch(/12.*16.*dez/);
    expect(formatTripRange('2026-12-12', '2026-12-16', 'en')).toMatch(/Dec 12.*16/);
  });
});
