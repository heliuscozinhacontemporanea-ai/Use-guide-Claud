import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from './locale';
import {
  destinationPath,
  LOCALIZED_ROUTES,
  localizedPath,
  parseDestinationPath,
  parseLocalizedPath,
  ROUTE_KEYS,
  resolveLocaleFromPathname,
  switchLocalePath,
} from './localizedRoutes';

describe('localizedRoutes', () => {
  it('nenhum caminho se repete entre rotas e idiomas', () => {
    const paths = ROUTE_KEYS.flatMap((key) => Object.values(LOCALIZED_ROUTES[key]));
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('todo caminho do mapa é reconhecido de volta', () => {
    for (const routeKey of ROUTE_KEYS) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(parseLocalizedPath(localizedPath(routeKey, locale))).toEqual({ locale, routeKey });
      }
    }
  });

  it('aceita barra final e ignora rotas fora do mapa', () => {
    expect(parseLocalizedPath('/eventos/')).toEqual({ locale: 'pt-BR', routeKey: 'events' });
    expect(parseLocalizedPath('/admin')).toBeNull();
    expect(resolveLocaleFromPathname('/checkout/result')).toBeNull();
    expect(resolveLocaleFromPathname('/en/tours')).toBe('en');
  });

  it('troca de idioma mantém a página e a query', () => {
    expect(switchLocalePath('/eventos', '?item=1&type=event', 'fr')).toBe(
      '/fr/evenements?item=1&type=event'
    );
    expect(switchLocalePath('/en', '', 'pt-BR')).toBe('/');
    expect(switchLocalePath('/admin', '', 'en')).toBe('/en');
  });

  it('página do destino: base traduzida e slug do lugar (D37)', () => {
    expect(destinationPath('barrinha-de-baixo', 'fr')).toBe('/fr/destinations/barrinha-de-baixo');
    expect(parseDestinationPath('/destinos/jericoacoara/')).toEqual({
      locale: 'pt-BR',
      slug: 'jericoacoara',
    });
    expect(parseDestinationPath('/en/destinations/Prea')).toBeNull();
    expect(parseDestinationPath('/destinos/a/b')).toBeNull();
    expect(resolveLocaleFromPathname('/en/destinations/prea')).toBe('en');
    expect(switchLocalePath('/destinos/prea', '?item=1', 'en')).toBe(
      '/en/destinations/prea?item=1'
    );
  });

  it('favoritos e reservas não são páginas: abrem no menu lateral', () => {
    expect(parseLocalizedPath('/favoritos')).toBeNull();
    expect(parseLocalizedPath('/en/bookings')).toBeNull();
    expect(ROUTE_KEYS).toHaveLength(11);
  });
});
