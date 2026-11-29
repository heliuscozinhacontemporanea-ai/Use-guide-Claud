import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { ProfileHighlightsComposition } from './ProfileHighlightsComposition';

const JERI = { timeZone: 'America/Fortaleza', city: 'Jijoca de Jericoacoara' };

const state = vi.hoisted(() => ({
  tickets: [] as unknown[],
  bookings: [] as unknown[],
  favorites: [] as unknown[],
  reviews: { data: [] as unknown[], hasMore: false },
}));

vi.mock('../../domain/ticketing', () => ({
  useUserTicketsAndOrders: () => ({ tickets: state.tickets, loading: false }),
}));
vi.mock('../../domain/bookings', () => ({
  useMyBookings: () => ({ data: state.bookings, loading: false }),
}));
vi.mock('../../domain/favorites', () => ({
  useFavorites: () => ({ favorites: state.favorites, loading: false }),
}));
vi.mock('../../domain/reviews', () => ({
  useMyReviews: () => ({ ...state.reviews, loading: false }),
}));

const ticket = (orderId: string, startsAt: string) => ({
  orderId,
  status: 'issued',
  eventSnapshot: { title: 'Luau na Duna', startsAt, locationName: 'Duna do Pôr do Sol', ...JERI },
});
const booking = (startsAt: string) => ({
  status: 'confirmed',
  participantsCount: 2,
  offer: { title: 'Buggy nas lagoas', startsAt, meetingPoint: 'Praça da vila', ...JERI },
});

function renderHighlights() {
  const handlers = {
    onOpenTickets: vi.fn(),
    onOpenBookings: vi.fn(),
    onOpenFavorites: vi.fn(),
    onOpenReviews: vi.fn(),
  };
  render(<ProfileHighlightsComposition {...handlers} />);
  return handlers;
}

describe('Perfil: Próximo e atalhos com "hoje" (D37)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    // 12:00 em Jericoacoara.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-28T15:00:00Z'));
    state.tickets = [];
    state.bookings = [];
    state.favorites = [];
    state.reviews = { data: [], hasMore: false };
  });
  afterEach(() => vi.useRealTimers());

  it('ingresso de hoje: selo Hoje no Próximo, só a hora, e "2 hoje" no atalho', () => {
    state.tickets = [ticket('o1', '2026-11-28T23:00:00Z'), ticket('o1', '2026-11-28T23:00:00Z')];
    const handlers = renderHighlights();
    // Só a hora do lugar, sem o dia; o aviso do fuso aparece quando a máquina do teste está em outro.
    const line = screen.getByText('Hoje').parentElement?.textContent ?? '';
    expect(line).toMatch(/^Hoje20:00( \(horário de Jijoca de Jericoacoara\))? · 2 ingressos$/);
    expect(screen.getByText('hoje').parentElement?.textContent).toBe('2 hoje');
    fireEvent.click(screen.getByRole('button', { name: /Luau na Duna/ }));
    expect(handlers.onOpenTickets).toHaveBeenCalled();
  });

  it('hoje e depois: "1 hoje · mais 2"; o que já começou não conta', () => {
    state.bookings = [
      booking('2026-11-28T12:00:00Z'),
      // 23:00 do dia 28 em Jeri, já dia 29 em UTC: ainda é hoje no lugar.
      booking('2026-11-29T02:00:00Z'),
      booking('2026-11-30T12:00:00Z'),
      booking('2026-12-02T12:00:00Z'),
    ];
    renderHighlights();
    expect(screen.getByText(/hoje · mais 2/).textContent).toBe('1 hoje · mais 2');
  });

  it('nada no dia: "2 próximas", sem selo; zero fica "0 próximo"', () => {
    state.bookings = [booking('2026-11-30T12:00:00Z'), booking('2026-12-02T12:00:00Z')];
    renderHighlights();
    expect(screen.queryByText('Hoje')).toBeNull();
    expect(screen.getByText(/próximas/).textContent).toBe('2 próximas');
    expect(screen.getByText(/próximo$/).textContent).toBe('0 próximo');
  });

  it('favoritos e avaliações com o número e "+" quando há mais páginas', () => {
    state.favorites = [{}, {}, {}];
    state.reviews = { data: Array.from({ length: 20 }, () => ({})), hasMore: true };
    renderHighlights();
    expect(screen.getByText(/salvos/).textContent).toBe('3 salvos');
    expect(screen.getByText(/feitas/).textContent).toBe('20+ feitas');
  });

  it('em francês: "1 aujourd’hui"', async () => {
    await i18n.changeLanguage('fr');
    state.tickets = [ticket('o1', '2026-11-28T23:00:00Z')];
    renderHighlights();
    expect(screen.getByText(/aujourd’hui$/).textContent).toBe('1 aujourd’hui');
  });
});
