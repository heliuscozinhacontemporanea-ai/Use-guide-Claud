import { Compass, Luggage, Tickets } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { isPageInsideTab, NAVIGATION, pageTitleKey } from './navigation';

const place = (routeKey: Parameters<typeof isPageInsideTab>[0]['routeKey'], extra = {}) => ({
  routeKey,
  destinationSlug: null,
  isDestinationsIndex: false,
  ...extra,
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

describe('NAVIGATION', () => {
  it('ícones da barra: bússola, ingressos e mala (2026-11-30)', () => {
    expect(NAVIGATION.map(({ tab, icon }) => [tab, icon])).toEqual([
      ['explore', Compass],
      ['experiences', Tickets],
      ['services', Luggage],
    ]);
  });
});
