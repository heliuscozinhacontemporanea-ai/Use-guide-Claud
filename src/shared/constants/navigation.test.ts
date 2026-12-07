import { describe, expect, it } from 'vitest';
import { activeTabOf, isPageInsideTab, pageTitleKey } from './navigation';

const place = (routeKey: Parameters<typeof isPageInsideTab>[0]['routeKey'], extra = {}) => ({
  routeKey,
  destinationSlug: null,
  isDestinationsIndex: false,
  ...extra,
});

describe('activeTabOf (D37 item 6)', () => {
  it('cada categoria acende a aba dela', () => {
    expect(activeTabOf(place('explore'))).toBe('explore');
    expect(activeTabOf(place('guide'))).toBe('explore');
    expect(activeTabOf(place('tours'))).toBe('experiences');
    expect(activeTabOf(place('rentals'))).toBe('services');
  });

  it('a lista dos destinos e a página do destino ficam na Explorar', () => {
    expect(activeTabOf(place(null, { isDestinationsIndex: true }))).toBe('explore');
    expect(activeTabOf(place(null, { destinationSlug: 'prea' }))).toBe('explore');
  });

  it('fora das abas (resultado do pagamento, página não encontrada) nenhuma acende', () => {
    expect(activeTabOf(place(null))).toBeNull();
  });
});

describe('isPageInsideTab (P18, P23)', () => {
  it('dicas, lista de destinos e página do destino são páginas abertas dentro da Explorar', () => {
    expect(isPageInsideTab(place('guide'))).toBe(true);
    expect(isPageInsideTab(place(null, { isDestinationsIndex: true }))).toBe(true);
    expect(isPageInsideTab(place(null, { destinationSlug: 'prea' }))).toBe(true);
  });

  it('a raiz das abas e as pílulas de categoria não são', () => {
    for (const routeKey of ['explore', 'experiences', 'tours', 'services', 'stays'] as const) {
      expect(isPageInsideTab(place(routeKey))).toBe(false);
    }
  });
});

describe('pageTitleKey', () => {
  it('título da aba, das dicas e da lista de destinos; a página do destino usa o nome do lugar', () => {
    expect(pageTitleKey({ routeKey: 'tours', isDestinationsIndex: false })).toBe(
      'navigation.experiences'
    );
    expect(pageTitleKey({ routeKey: 'guide', isDestinationsIndex: false })).toBe('navigation.tips');
    expect(pageTitleKey({ routeKey: null, isDestinationsIndex: true })).toBe(
      'explore.destinations.title'
    );
    expect(pageTitleKey({ routeKey: null, isDestinationsIndex: false })).toBeNull();
  });
});
