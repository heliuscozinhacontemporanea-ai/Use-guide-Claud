import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { useDestinationContextStore } from '../stores/destinationContextStore';
import type { GuideItem } from '../types/guide';
import { TabListView } from './TabListView';

const tour = (id: string) =>
  ({
    id,
    name: id,
    description: '',
    category: 'tour',
    image: '',
    location: 'Jericoacoara',
  }) as GuideItem;

const retry = vi.fn();
let catalog: { items: GuideItem[]; loading: boolean; error: string | null };

vi.mock('../hooks/useGuideCatalog', () => ({
  useGuideCatalog: () => ({
    ...catalog,
    events: [],
    featured: { pools: {}, slots: 0 },
    destinationPhotos: {},
    retry,
  }),
}));

const renderTab = () =>
  render(
    <MemoryRouter initialEntries={['/passeios']}>
      <TabListView tab="experiences" routeKey="tours" onSelectItem={vi.fn()} />
    </MemoryRouter>
  );

describe('TabListView', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    useDestinationContextStore.setState({ slug: null });
    retry.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('na volta à aba, com o catálogo assinado de novo, os cartões que já chegaram continuam (P23)', () => {
    catalog = { items: [tour('Buggy do Preá')], loading: true, error: null };
    renderTab();
    expect(screen.getByText('Buggy do Preá')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('sem nada ainda, o skeleton só aparece depois de ~150 ms (P15)', () => {
    vi.useFakeTimers();
    catalog = { items: [], loading: true, error: null };
    renderTab();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Nada por aqui/)).toBeNull();
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
  });

  it('erro do catálogo mostra a frase traduzida e "Tentar de novo", nunca a lista vazia (V7)', async () => {
    catalog = { items: [], loading: false, error: 'falha' };
    await i18n.changeLanguage('fr');
    renderTab();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de charger les options pour le moment.'
    );
    expect(screen.queryByText(/Rien pour l’instant/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Réessayer/ }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('as pílulas da aba vêm com o ícone e o nome para o leitor de tela (D43)', () => {
    catalog = { items: [], loading: false, error: null };
    renderTab();
    expect(screen.getByRole('button', { name: 'Passeios' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    const all = screen.getByRole('button', { name: 'Todas' });
    expect(all).toHaveAttribute('aria-label', 'Todas');
    expect(all.querySelector('svg')).not.toBeNull();
  });
});
