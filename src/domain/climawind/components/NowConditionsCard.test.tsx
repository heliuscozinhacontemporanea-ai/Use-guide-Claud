import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { NowConditionsCard } from './NowConditionsCard';

vi.mock('../hooks/useClimaWind', () => ({
  useClimaWind: () => ({
    loading: false,
    data: { windSpeed: 18, windDir: 45, temp: 28 },
  }),
}));
vi.mock('./ConditionsDetailModal', () => ({ ConditionsDetailModal: () => null }));

describe('NowConditionsCard (D37)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('preposição do lugar, vento, temperatura e o pôr do sol de hoje', () => {
    // 12:00 em Fortaleza: o pôr do sol de hoje ainda vem.
    vi.setSystemTime(new Date('2026-11-29T15:00:00Z'));
    render(<NowConditionsCard placeName="Preá" placeKey="prea" />);
    const card = screen.getByRole('button');
    expect(card.textContent).toContain('Agora no Preá');
    expect(card.textContent).toContain('18 nós NE');
    expect(card.textContent).toContain('28 °C');
    expect(card.textContent).toMatch(/Pôr do sol17:[34]\d/);
  });

  it('depois do pôr do sol mostra o de amanhã; sem chave do lugar, "Agora em"', () => {
    vi.setSystemTime(new Date('2026-11-30T00:30:00Z'));
    render(<NowConditionsCard placeName="Jericoacoara" />);
    const card = screen.getByRole('button');
    expect(card.textContent).toContain('Agora em Jericoacoara');
    expect(card.textContent).toMatch(/Pôr do sol17:[34]\d/);
  });
});
