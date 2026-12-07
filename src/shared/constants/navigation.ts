import {
  ArrowRightLeft,
  BedDouble,
  Calendars,
  Compass,
  GalleryVerticalEnd,
  LayoutGrid,
  Luggage,
  MapPinned,
  PersonCycling,
  Tickets,
  Utensils,
} from 'lucide-react';
import type { RouteKey } from '../i18n';

export type NavTab = 'explore' | 'experiences' | 'services';

/** Barra inferior da D37: Explorar · Experiências · Serviços (ícones trocados em 2026-11-30). */
export const NAVIGATION: ReadonlyArray<{
  tab: NavTab;
  routeKey: RouteKey;
  translationKey: string;
  icon: typeof Compass;
}> = [
  { tab: 'explore', routeKey: 'explore', translationKey: 'navigation.explore', icon: Compass },
  {
    tab: 'experiences',
    routeKey: 'experiences',
    translationKey: 'navigation.experiences',
    icon: Tickets,
  },
  {
    tab: 'services',
    routeKey: 'services',
    translationKey: 'navigation.services',
    icon: Luggage,
  },
];

/**
 * Pílulas de filtro de cada aba (D37 item 8): a primeira é a aba inteira; as outras são as páginas
 * das categorias, que continuam com URL própria. Dicas ficam na Explorar (D37 item 7).
 */
export const TAB_FILTERS: Record<
  Exclude<NavTab, 'explore'>,
  ReadonlyArray<{ routeKey: RouteKey; translationKey: string; icon: typeof Compass }>
> = {
  experiences: [
    { routeKey: 'experiences', translationKey: 'navigation.allExperiences', icon: LayoutGrid },
    { routeKey: 'tours', translationKey: 'navigation.tours', icon: MapPinned },
    { routeKey: 'events', translationKey: 'navigation.events', icon: Calendars },
    { routeKey: 'attractions', translationKey: 'navigation.attractions', icon: GalleryVerticalEnd },
  ],
  services: [
    { routeKey: 'services', translationKey: 'navigation.allServices', icon: LayoutGrid },
    { routeKey: 'stays', translationKey: 'navigation.accommodations', icon: BedDouble },
    { routeKey: 'restaurants', translationKey: 'navigation.restaurants', icon: Utensils },
    { routeKey: 'transfers', translationKey: 'navigation.transfers', icon: ArrowRightLeft },
    { routeKey: 'rentals', translationKey: 'navigation.rentals', icon: PersonCycling },
  ],
};

const TAB_OF_ROUTE: Record<RouteKey, NavTab> = {
  explore: 'explore',
  guide: 'explore',
  experiences: 'experiences',
  tours: 'experiences',
  events: 'experiences',
  attractions: 'experiences',
  services: 'services',
  stays: 'services',
  restaurants: 'services',
  transfers: 'services',
  rentals: 'services',
};

/** Aba que fica acesa numa página: cada categoria pertence a uma aba. */
export function tabOfRoute(routeKey: RouteKey | null): NavTab | null {
  return routeKey ? TAB_OF_ROUTE[routeKey] : null;
}

const SCREEN_TITLE_KEY: Record<NavTab, string> = {
  explore: 'navigation.explore',
  experiences: 'navigation.experiences',
  services: 'navigation.services',
};

/** Nome da tela no topo principal (D37): o da aba; a página de dicas tem o próprio. */
export function screenTitleKey(routeKey: RouteKey | null): string | null {
  if (routeKey === 'guide') return 'navigation.tips';
  const tab = tabOfRoute(routeKey);
  return tab ? SCREEN_TITLE_KEY[tab] : null;
}

/**
 * Página aberta dentro da Explorar (dicas, lista de destinos e página do destino): tem `<` no topo,
 * volta arrastando da esquerda para a direita (P18) e a aba ativa volta à raiz (P23). Nas outras abas
 * as pílulas só filtram a mesma página.
 */
export function isPageInsideTab(place: {
  routeKey: RouteKey | null;
  destinationSlug: string | null;
  isDestinationsIndex: boolean;
}): boolean {
  if (place.destinationSlug || place.isDestinationsIndex) return true;
  return place.routeKey === 'guide';
}

/** Título grande da página: a lista dos destinos é da Explorar e tem título próprio, como a de dicas. */
export function pageTitleKey(place: {
  routeKey: RouteKey | null;
  isDestinationsIndex: boolean;
}): string | null {
  return place.isDestinationsIndex ? 'explore.destinations.title' : screenTitleKey(place.routeKey);
}
