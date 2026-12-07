import { useCallback, useEffect, useRef } from 'react';
import type { Location } from 'react-router-dom';
import { activeTabOf, type NavTab } from '../shared/constants/navigation';
import {
  parseDestinationPath,
  parseDestinationsIndexPath,
  parseLocalizedPath,
  type RouteKey,
} from '../shared/i18n';

/** Parâmetros que formam "a página aberta" numa aba (o anúncio ou o evento em tela cheia). */
const PAGE_PARAMS = ['item', 'type'] as const;

export interface TabPlace {
  routeKey: RouteKey;
  search: string;
  /** Página de um destino, que fica na aba Explorar (D37). */
  destinationSlug?: string;
  /** Lista dos destinos, também na aba Explorar (D37). */
  destinationsIndex?: boolean;
}

/**
 * Cada aba da barra inferior guarda onde estava (DESIGN.md P23): a pílula escolhida e o anúncio
 * aberto. Guarda a chave da rota, e não o caminho, para seguir o idioma ativo. A rolagem de cada
 * página já é guardada por `useScrollContainer`.
 */
export function useTabMemory(location: Location) {
  const memory = useRef<Partial<Record<NavTab, TabPlace>>>({});

  useEffect(() => {
    const destination = parseDestinationPath(location.pathname);
    const destinationsIndex = parseDestinationsIndexPath(location.pathname) !== null;
    const parsed = parseLocalizedPath(location.pathname);
    const tab = activeTabOf({
      routeKey: parsed?.routeKey ?? null,
      destinationSlug: destination?.slug ?? null,
      isDestinationsIndex: destinationsIndex,
    });
    if (!tab || (!parsed && !destination && !destinationsIndex)) return;
    const params = new URLSearchParams(location.search);
    const kept = new URLSearchParams();
    for (const key of PAGE_PARAMS) {
      const value = params.get(key);
      if (value) kept.set(key, value);
    }
    const search = kept.toString();
    memory.current[tab] = {
      routeKey: parsed?.routeKey ?? 'explore',
      search: search ? `?${search}` : '',
      ...(destination ? { destinationSlug: destination.slug } : {}),
      ...(destinationsIndex ? { destinationsIndex: true } : {}),
    };
  }, [location.pathname, location.search]);

  return useCallback((tab: NavTab): TabPlace | null => memory.current[tab] ?? null, []);
}
