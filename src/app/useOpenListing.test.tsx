import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BrowserRouter, MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { GuideItem } from '../domain/guide';
import { createPageStack } from '../ui/hooks/pageStack';
import { useOpenListing } from './useOpenListing';

const TOUR = { id: 'i1', name: 'Buggy', category: 'tour' } as GuideItem;
const EVENT = { id: 'ev1', name: 'Luau', category: 'event' } as GuideItem;

function setup(url: string, before?: string) {
  const entries = before ? [before, url] : [url];
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      {children}
    </MemoryRouter>
  );
  return renderHook(
    () => ({
      listing: useOpenListing({ items: [TOUR], events: [EVENT], catalogReady: true }),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    { wrapper }
  );
}

describe('useOpenListing', () => {
  it('lê o anúncio aberto da URL, item ou evento', () => {
    expect(setup('/passeios?item=i1&type=item').result.current.listing.selectedItem).toBe(TOUR);
    expect(setup('/eventos?item=ev1&type=event').result.current.listing.selectedItem).toBe(EVENT);
    expect(setup('/passeios?item=ev1&type=item').result.current.listing.selectedItem).toBeNull();
  });

  it('abrir e fechar mudam só os parâmetros do anúncio', () => {
    const { result } = setup('/passeios?menu=1');
    act(() => result.current.listing.setSelectedItem(EVENT));
    expect(result.current.location.search).toBe('?menu=1&item=ev1&type=event');
    act(() => result.current.listing.setSelectedItem(null));
    expect(result.current.location.search).toBe('?menu=1');
  });
});

describe('useOpenListing · fechar tira o anúncio do histórico (P19)', () => {
  it('aberto por um toque, fechar volta: o voltar seguinte sai da tela, sem reabrir', () => {
    const { result } = setup('/passeios?menu=1', '/');
    act(() => result.current.listing.setSelectedItem(TOUR));
    act(() => result.current.listing.setSelectedItem(null));
    expect(result.current.location.search).toBe('?menu=1');
    act(() => result.current.navigate(-1));
    expect(result.current.location.pathname).toBe('/');
  });

  it('aberto por link, fechar tira o anúncio da mesma entrada', () => {
    const { result } = setup('/passeios?item=i1&type=item', '/');
    act(() => result.current.listing.setSelectedItem(null));
    expect(result.current.location.search).toBe('');
    expect(result.current.listing.selectedItem).toBeNull();
    act(() => result.current.navigate(-1));
    expect(result.current.location.pathname).toBe('/');
  });
});

describe('useOpenListing · fechar com passos da reserva abertos (P19)', () => {
  const open = (url: string) => {
    window.history.pushState(null, '', '/');
    window.history.pushState(null, '', url);
    return renderHook(
      () => ({
        listing: useOpenListing({ items: [TOUR], events: [EVENT], catalogReady: true }),
        location: useLocation(),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <BrowserRouter>{children}</BrowserRouter>
        ),
      }
    );
  };
  const addSteps = () => {
    const steps = createPageStack<string>('booking-o1');
    act(() => steps.push('details'));
    act(() => steps.push('checkout'));
  };

  it('aberto por um toque: sai o anúncio com os passos', async () => {
    const { result } = open('/passeios');
    act(() => result.current.listing.setSelectedItem(TOUR));
    addSteps();
    act(() => result.current.listing.setSelectedItem(null));
    await waitFor(() => expect(result.current.location.search).toBe(''));
    expect(result.current.location.pathname).toBe('/passeios');
    expect(result.current.listing.selectedItem).toBeNull();
  });

  it('aberto por link: tira os passos e depois o anúncio', async () => {
    const { result } = open('/passeios?item=i1&type=item');
    addSteps();
    act(() => result.current.listing.setSelectedItem(null));
    await waitFor(() => expect(result.current.location.search).toBe(''));
    expect(result.current.listing.selectedItem).toBeNull();
    expect((window.history.state as { ugPages?: string[] } | null)?.ugPages).toBeUndefined();
  });
});

describe('useOpenListing · foto que cresce do cartão', () => {
  it('cresce só depois de um toque; restaurado da URL, não', () => {
    const { result } = setup('/passeios?item=i1&type=item');
    expect(result.current.listing.growsFromCard).toBe(false);

    act(() => result.current.listing.setSelectedItem(null));
    act(() => result.current.listing.setSelectedItem(TOUR));
    expect(result.current.listing.growsFromCard).toBe(true);
  });

  it('trocar de aba e voltar restaura o anúncio sem crescer do cartão', () => {
    const { result } = setup('/passeios');
    act(() => result.current.listing.setSelectedItem(TOUR));
    expect(result.current.listing.growsFromCard).toBe(true);
    act(() => result.current.navigate('/restaurantes'));
    act(() => result.current.navigate('/passeios?item=i1&type=item'));
    expect(result.current.listing.selectedItem).toBe(TOUR);
    expect(result.current.listing.growsFromCard).toBe(false);
  });
});
