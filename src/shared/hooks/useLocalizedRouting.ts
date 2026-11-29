import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { type NavigateOptions, useLocation, useNavigate } from 'react-router-dom';
import {
  DEFAULT_LOCALE,
  DESTINATION_BASE_PATHS,
  destinationPath,
  type Locale,
  localizedPath,
  normalizeLocale,
  parseDestinationPath,
  parseDestinationsIndexPath,
  parseLocalizedPath,
  resolveLocaleFromPathname,
  type RouteKey,
  saveLocaleChoice,
  switchLocalePath,
} from '../i18n';

/** Navegação pelas chaves de rota no idioma ativo (decisão D6). Nunca use caminhos fixos como '/eventos'. */
export function useLocalizedRouting() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const parsed = parseLocalizedPath(location.pathname);
  const destination = parseDestinationPath(location.pathname);
  const destinationsIndex = parseDestinationsIndexPath(location.pathname);
  const locale: Locale =
    parsed?.locale ??
    destination?.locale ??
    destinationsIndex ??
    normalizeLocale(i18n.resolvedLanguage ?? i18n.language) ??
    DEFAULT_LOCALE;

  const pathFor = useCallback((routeKey: RouteKey) => localizedPath(routeKey, locale), [locale]);

  const goTo = useCallback(
    (routeKey: RouteKey, search = '', options?: NavigateOptions) =>
      navigate(`${localizedPath(routeKey, locale)}${search}`, options),
    [navigate, locale]
  );

  /** Página de um destino (D37), no idioma ativo. */
  const destinationPathFor = useCallback((slug: string) => destinationPath(slug, locale), [locale]);
  /** Lista dos destinos ("Ver todos" da Explorar, D37). */
  const destinationsIndexPath = DESTINATION_BASE_PATHS[locale];

  /** Troca escolhida pela pessoa: grava a escolha e leva para a mesma página no novo idioma. */
  const switchLocale = useCallback(
    (target: Locale) => {
      saveLocaleChoice(target);
      if (parsed || destination || destinationsIndex) {
        navigate(switchLocalePath(location.pathname, location.search, target));
      }
      void i18n.changeLanguage(target);
    },
    [parsed, destination, destinationsIndex, navigate, location.pathname, location.search, i18n]
  );

  return {
    locale,
    routeKey: parsed?.routeKey ?? null,
    destinationSlug: destination?.slug ?? null,
    isDestinationsIndex: destinationsIndex !== null,
    pathFor,
    destinationPathFor,
    destinationsIndexPath,
    goTo,
    switchLocale,
  };
}

/** Mantém o idioma ativo igual ao da URL; rotas fora do mapa (/admin, /checkout/result) não mudam o idioma. */
export function useSyncLocaleWithUrl(): void {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  const urlLocale = resolveLocaleFromPathname(pathname);

  useEffect(() => {
    if (urlLocale && normalizeLocale(i18n.language) !== urlLocale) {
      void i18n.changeLanguage(urlLocale);
    }
  }, [urlLocale, i18n]);
}
