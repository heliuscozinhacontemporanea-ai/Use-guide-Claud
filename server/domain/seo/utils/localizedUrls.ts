import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '../../../shared/kernel/locale';
import {
  DESTINATION_BASE_PATHS,
  destinationPath,
  localizedPath,
  type RouteKey,
} from '../../../shared/kernel/localizedRoutes';
import type { SeoAlternate } from '../types/seoTypes';
import { SITE_URL } from './routeSeo';

export function absoluteUrl(routeKey: RouteKey, locale: Locale, search = ''): string {
  return `${SITE_URL}${localizedPath(routeKey, locale)}${search}`;
}

/** Uma URL por idioma + `x-default` (versão pt-BR), mantendo a mesma query. */
export function buildAlternates(routeKey: RouteKey, search = ''): SeoAlternate[] {
  return [
    ...SUPPORTED_LOCALES.map((locale) => ({
      hreflang: locale,
      href: absoluteUrl(routeKey, locale, search),
    })),
    { hreflang: 'x-default' as const, href: absoluteUrl(routeKey, DEFAULT_LOCALE, search) },
  ];
}

export function itemSearch(id: string, isEvent: boolean): string {
  return `?item=${encodeURIComponent(id)}&type=${isEvent ? 'event' : 'item'}`;
}

/** URL absoluta da página de um destino (D37). */
export function destinationUrl(slug: string, locale: Locale): string {
  return `${SITE_URL}${destinationPath(slug, locale)}`;
}

export function buildDestinationAlternates(slug: string): SeoAlternate[] {
  return [
    ...SUPPORTED_LOCALES.map((locale) => ({
      hreflang: locale,
      href: destinationUrl(slug, locale),
    })),
    { hreflang: 'x-default' as const, href: destinationUrl(slug, DEFAULT_LOCALE) },
  ];
}

/** URL absoluta da lista dos destinos (D37). */
export function destinationsIndexUrl(locale: Locale): string {
  return `${SITE_URL}${DESTINATION_BASE_PATHS[locale]}`;
}

export function buildDestinationsIndexAlternates(): SeoAlternate[] {
  return [
    ...SUPPORTED_LOCALES.map((locale) => ({
      hreflang: locale,
      href: destinationsIndexUrl(locale),
    })),
    { hreflang: 'x-default' as const, href: destinationsIndexUrl(DEFAULT_LOCALE) },
  ];
}
