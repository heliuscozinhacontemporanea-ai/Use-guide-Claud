import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { useDestinationContextStore } from '../stores/destinationContextStore';
import type { GuideItem } from '../types/guide';
import type { CatalogAvailability } from '../utils/catalogAvailability';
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
let catalog: {
  items: GuideItem[];
  loading: boolean;
  error: string | null;
  availability: CatalogAvailability;
};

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

  it('com o catálogo pronto, os cartões e o total aparecem', () => {
    catalog = {
      items: [tour('Buggy do Preá')],
      loading: false,
      error: null,
      availability: 'ready',
    };
    renderTab();
    expect(screen.getByText('Buggy do Preá')).toBeInTheDocument();
    expect(screen.getByText('1 opção')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('sem internet e nada carregado: o aviso no lugar do skeleton e sem o total (B94)', () => {
    vi.useFakeTimers();
    catalog = { items: [], loading: true, error: null, availability: 'offline' };
    renderTab();
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sem internetAs opções aparecem assim que a conexão voltar.'
    );
    expect(document.querySelector('.animate-pulse-slow')).toBeNull();
    expect(screen.queryByText(/^(\d+ opç|Nenhuma opção)/)).toBeNull();
    expect(screen.queryByText(/Nada por aqui/)).toBeNull();
  });

  it('sem internet com o que já carregou: a faixa acima dos cartões (B94)', async () => {
    catalog = {
      items: [tour('Buggy do Preá')],
      loading: false,
      error: null,
      availability: 'stale',
    };
    await i18n.changeLanguage('fr');
    renderTab();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Hors connexion. Vous voyez ce qui a déjà été chargé.'
    );
    expect(screen.getByText('Buggy do Preá')).toBeInTheDocument();
    expect(screen.getByText('1 option')).toBeInTheDocument();
  });

  it('sem nada ainda, o skeleton só aparece depois de ~150 ms (P15)', () => {
    vi.useFakeTimers();
    catalog = { items: [], loading: true, error: null, availability: 'ready' };
    renderTab();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Nada por aqui/)).toBeNull();
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
  });

  it('erro do catálogo mostra a frase traduzida e "Tentar de novo", nunca a lista vazia (V7)', async () => {
    catalog = { items: [], loading: false, error: 'falha', availability: 'error' };
    await i18n.changeLanguage('fr');
    renderTab();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de charger les options pour le moment.'
    );
    expect(screen.queryByText(/Rien pour l’instant/)).toBeNull();
    expect(screen.queryByText(/^(\d+ options?|Aucune option)$/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Réessayer/ }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('as pílulas da aba vêm com o ícone e o nome para o leitor de tela (D43)', () => {
    catalog = { items: [], loading: false, error: null, availability: 'ready' };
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
