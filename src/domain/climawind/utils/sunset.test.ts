import { describe, expect, it } from 'vitest';
import { sunsetAt } from './sunset';

const hhmm = (date: Date | null, timeZone: string) =>
  date &&
  new Intl.DateTimeFormat('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit' }).format(date);

describe('pôr do sol calculado no app (D37, "Agora em")', () => {
  // Referências: tábuas do U.S. Naval Observatory / timeanddate.com, com 2 min de tolerância.
  it.each([
    ['2026-06-21', 51.4769, 0, 'Europe/London', '21:21'],
    ['2026-12-21', -22.9068, -43.1729, 'America/Sao_Paulo', '18:37'],
    ['2026-03-20', 35.6762, 139.6503, 'Asia/Tokyo', '17:53'],
  ])('%s em (%f, %f) fica a até 2 min de %s', (day, lat, lon, timeZone, expected) => {
    const got = hhmm(sunsetAt(day, lat, lon), timeZone) ?? '';
    const minutes = (value: string) => {
      const [h, m] = value.split(':').map(Number);
      return (h ?? 0) * 60 + (m ?? 0);
    };
    expect(Math.abs(minutes(got) - minutes(expected))).toBeLessThanOrEqual(2);
  });

  it('Jericoacoara: fim de novembro, por volta de 17:40 no horário do lugar', () => {
    expect(hhmm(sunsetAt('2026-11-29', -2.805, -40.44), 'America/Fortaleza')).toMatch(
      /^17:[34]\d$/
    );
  });

  it('sem pôr do sol (verão polar) ou data inválida: null', () => {
    expect(sunsetAt('2026-06-21', 69.65, 18.96)).toBeNull();
    expect(sunsetAt('ontem', -2.8, -40.4)).toBeNull();
  });
});
