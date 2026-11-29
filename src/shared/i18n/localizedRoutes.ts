import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from './locale';

export const ROUTE_KEYS = [
  'explore',
  'experiences',
  'services',
  'events',
  'tours',
  'transfers',
  'rentals',
  'stays',
  'restaurants',
  'attractions',
  'guide',
] as const;
export type RouteKey = (typeof ROUTE_KEYS)[number];

/**
 * Fonte única das URLs por idioma (decisão D6): português na raiz, en e fr em pastas com slug traduzido.
 * Espelhada em server/shared/kernel/localizedRoutes.ts; o teste de paridade garante que são iguais.
 */
export const LOCALIZED_ROUTES: Record<RouteKey, Record<Locale, string>> = {
  explore: { 'pt-BR': '/', en: '/en', fr: '/fr' },
  experiences: { 'pt-BR': '/experiencias', en: '/en/experiences', fr: '/fr/experiences' },
  services: { 'pt-BR': '/servicos', en: '/en/services', fr: '/fr/services' },
  events: { 'pt-BR': '/eventos', en: '/en/events', fr: '/fr/evenements' },
  tours: { 'pt-BR': '/passeios', en: '/en/tours', fr: '/fr/excursions' },
  transfers: { 'pt-BR': '/translados', en: '/en/transfers', fr: '/fr/transferts' },
  rentals: { 'pt-BR': '/alugueis', en: '/en/rentals', fr: '/fr/locations' },
  stays: { 'pt-BR': '/pousadas', en: '/en/stays', fr: '/fr/hebergements' },
  restaurants: { 'pt-BR': '/restaurantes', en: '/en/restaurants', fr: '/fr/restaurants' },
  attractions: { 'pt-BR': '/pontos', en: '/en/attractions', fr: '/fr/attractions' },
  guide: { 'pt-BR': '/info', en: '/en/travel-guide', fr: '/fr/guide-pratique' },
};

function normalizePathname(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function localizedPath(routeKey: RouteKey, locale: Locale): string {
  return LOCALIZED_ROUTES[routeKey][locale];
}

export function parseLocalizedPath(
  pathname: string
): { locale: Locale; routeKey: RouteKey } | null {
  const normalized = normalizePathname(pathname);
  for (const routeKey of ROUTE_KEYS) {
    for (const locale of SUPPORTED_LOCALES) {
      if (LOCALIZED_ROUTES[routeKey][locale] === normalized) {
        return { locale, routeKey };
      }
    }
  }
  return null;
}

/**
 * Página de um destino (D37): base traduzida e o slug do destino, que é nome de lugar e não se traduz
 * (`/destinos/jericoacoara`, `/en/destinations/jericoacoara`).
 */
export const DESTINATION_BASE_PATHS: Record<Locale, string> = {
  'pt-BR': '/destinos',
  en: '/en/destinations',
  fr: '/fr/destinations',
};

const DESTINATION_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function destinationPath(slug: string, locale: Locale): string {
  return `${DESTINATION_BASE_PATHS[locale]}/${slug}`;
}

export function parseDestinationPath(pathname: string): { locale: Locale; slug: string } | null {
  const normalized = normalizePathname(pathname);
  for (const locale of SUPPORTED_LOCALES) {
    const base = `${DESTINATION_BASE_PATHS[locale]}/`;
    if (!normalized.startsWith(base)) continue;
    const slug = normalized.slice(base.length);
    return DESTINATION_SLUG.test(slug) && slug.length <= 60 ? { locale, slug } : null;
  }
  return null;
}

/** Lista dos destinos (D37): o próprio endereço-base, sem slug. Devolve o idioma da URL. */
export function parseDestinationsIndexPath(pathname: string): Locale | null {
  const normalized = normalizePathname(pathname);
  return SUPPORTED_LOCALES.find((locale) => DESTINATION_BASE_PATHS[locale] === normalized) ?? null;
}

/** Mesma página em outro idioma, preservando a query (ex: `?item=&type=`). Fora do mapa, vai para a home. */
export function switchLocalePath(pathname: string, search: string, target: Locale): string {
  if (parseDestinationsIndexPath(pathname)) return `${DESTINATION_BASE_PATHS[target]}${search}`;
  const destination = parseDestinationPath(pathname);
  if (destination) return `${destinationPath(destination.slug, target)}${search}`;
  const parsed = parseLocalizedPath(pathname);
  const basePath = localizedPath(parsed?.routeKey ?? 'explore', target);
  return `${basePath}${search}`;
}

export function resolveLocaleFromPathname(pathname: string): Locale | null {
  return (
    parseLocalizedPath(pathname)?.locale ??
    parseDestinationPath(pathname)?.locale ??
    parseDestinationsIndexPath(pathname)
  );
}

export { DEFAULT_LOCALE };
