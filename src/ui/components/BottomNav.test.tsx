import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { BottomNav } from './BottomNav';

function Where() {
  const { pathname, search } = useLocation();
  return <span data-testid="where">{`${pathname}${search}`}</span>;
}

describe('BottomNav (D37, P23)', () => {
  it('mostra as três abas com nome, e a categoria acende a aba dela', () => {
    render(
      <MemoryRouter initialEntries={['/passeios']}>
        <BottomNav />
      </MemoryRouter>
    );
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      i18n.t('navigation.explore'),
      i18n.t('navigation.experiences'),
      i18n.t('navigation.services'),
    ]);
    const experiences = screen.getByRole('link', { name: i18n.t('navigation.experiences') });
    expect(experiences.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: i18n.t('navigation.explore') })).not.toHaveAttribute(
      'aria-current'
    );
  });

  it('a aba volta para a pílula e o anúncio que estavam abertos nela', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <BottomNav
          rememberedPlace={(tab) =>
            tab === 'services' ? { routeKey: 'stays', search: '?item=x1&type=item' } : null
          }
        />
      </MemoryRouter>
    );
    const services = screen.getByRole('link', { name: i18n.t('navigation.services') });
    expect(services.getAttribute('href')).toBe('/pousadas?item=x1&type=item');
    const experiences = screen.getByRole('link', { name: i18n.t('navigation.experiences') });
    expect(experiences.getAttribute('href')).toBe('/experiencias');
  });

  it('a lista dos destinos acende a Explorar, e a Explorar volta para ela (D37)', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/en/destinations']}>
        <BottomNav />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: i18n.t('navigation.explore') })).toHaveAttribute(
      'aria-current',
      'page'
    );
    unmount();
    render(
      <MemoryRouter initialEntries={['/passeios']}>
        <BottomNav
          rememberedPlace={(tab) =>
            tab === 'explore' ? { routeKey: 'explore', search: '', destinationsIndex: true } : null
          }
        />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('link', { name: i18n.t('navigation.explore') }).getAttribute('href')
    ).toBe('/destinos');
  });

  it('tocar na aba ativa na raiz chama onReselect em vez de navegar', () => {
    const onReselect = vi.fn();
    render(
      <MemoryRouter initialEntries={['/?item=x1&type=item']}>
        <BottomNav onReselect={onReselect} />
        <Where />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('link', { name: i18n.t('navigation.explore') }));
    expect(onReselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('where').textContent).toBe('/?item=x1&type=item');
  });

  it('com página aberta na Explorar, tocar na aba volta à raiz (P23)', () => {
    for (const start of ['/destinos/prea', '/destinos', '/info', '/en/destinations/prea']) {
      const onReselect = vi.fn();
      const { unmount } = render(
        <MemoryRouter initialEntries={[start]}>
          <BottomNav onReselect={onReselect} />
          <Where />
        </MemoryRouter>
      );
      fireEvent.click(screen.getByRole('link', { name: i18n.t('navigation.explore') }));
      expect(onReselect).not.toHaveBeenCalled();
      expect(screen.getByTestId('where').textContent).toBe(
        start.startsWith('/en') ? '/en' : '/'
      );
      unmount();
    }
  });

  it('nas outras abas a pílula é filtro: tocar na aba ativa não troca de página', () => {
    const onReselect = vi.fn();
    render(
      <MemoryRouter initialEntries={['/passeios']}>
        <BottomNav onReselect={onReselect} />
        <Where />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('link', { name: i18n.t('navigation.experiences') }));
    expect(onReselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('where').textContent).toBe('/passeios');
  });

  it('segue o idioma da URL', () => {
    render(
      <MemoryRouter initialEntries={['/fr']}>
        <BottomNav />
      </MemoryRouter>
    );
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/fr',
      '/fr/experiences',
      '/fr/services',
    ]);
  });
});
