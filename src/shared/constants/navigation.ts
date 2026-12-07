import type { RouteKey } from '../i18n';

export type NavTab = 'explore' | 'experiences' | 'services';

/** Rotas que viram pílula de filtro numa aba (as da Explorar não têm pílula). */
export type FilterRouteKey = Exclude<RouteKey, 'explore' | 'guide'>;

/** Barra inferior da D37: Explorar · Experiências · Serviços (os ícones ficam em `src/ui`, §3.2). */
export const NAVIGATION: ReadonlyArray<{
  tab: NavTab;
  routeKey: RouteKey;
  translationKey: string;
}> = [
  { tab: 'explore', routeKey: 'explore', translationKey: 'navigation.explore' },
  { tab: 'experiences', routeKey: 'experiences', translationKey: 'navigation.experiences' },
  { tab: 'services', routeKey: 'services', translationKey: 'navigation.services' },
];

/**
 * Pílulas de filtro de cada aba (D37 item 8): a primeira é a aba inteira; as outras são as páginas
 * das categorias, que continuam com URL própria. Dicas ficam na Explorar (D37 item 7).
 */
export const TAB_FILTERS: Record<
  Exclude<NavTab, 'explore'>,
  ReadonlyArray<{ routeKey: FilterRouteKey; translationKey: string }>
> = {
  experiences: [
    { routeKey: 'experiences', translationKey: 'navigation.allExperiences' },
    { routeKey: 'tours', translationKey: 'navigation.tours' },
    { routeKey: 'events', translationKey: 'navigation.events' },
    { routeKey: 'attractions', translationKey: 'navigation.attractions' },
  ],
  services: [
    { routeKey: 'services', translationKey: 'navigation.allServices' },
    { routeKey: 'stays', translationKey: 'navigation.accommodations' },
    { routeKey: 'restaurants', translationKey: 'navigation.restaurants' },
    { routeKey: 'transfers', translationKey: 'navigation.transfers' },
    { routeKey: 'rentals', translationKey: 'navigation.rentals' },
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

/** Aba acesa na barra inferior: a lista dos destinos e a página do destino ficam na Explorar (D37 item 6). */
export function activeTabOf(place: {
  routeKey: RouteKey | null;
  destinationSlug: string | null;
  isDestinationsIndex: boolean;
}): NavTab | null {
  if (place.destinationSlug || place.isDestinationsIndex) return 'explore';
  return tabOfRoute(place.routeKey);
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
