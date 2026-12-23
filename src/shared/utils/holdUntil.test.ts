import { describe, expect, it } from 'vitest';
import { i18n } from '../i18n';
import { holdUntil } from './holdUntil';

const EXPIRES = '2026-12-22T17:32:00.000Z';

describe('holdUntil', () => {
  it('mostra a hora no fuso do lugar, com o lugar para quem está em outro fuso', () => {
    const t = i18n.getFixedT('pt-BR');
    const here = holdUntil(t, { expiresAt: EXPIRES, timeZone: 'America/Fortaleza' }, 'pt-BR');
    expect(here).toMatch(/^14:32/);
    const away = holdUntil(
      t,
      { expiresAt: EXPIRES, timeZone: 'Asia/Tokyo', city: 'Tóquio' },
      'pt-BR'
    );
    expect(away).toMatch(/^02:32.*Tóquio/);
  });

  it('sem prazo gravado, não inventa hora', () => {
    expect(holdUntil(i18n.getFixedT('pt-BR'), { expiresAt: null }, 'pt-BR')).toBe('');
  });
});
