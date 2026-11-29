import { describe, expect, it } from 'vitest';
import * as frontendLocale from '../../../src/shared/i18n/locale';
import * as frontendRoutes from '../../../src/shared/i18n/localizedRoutes';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locale';
import * as backendRoutes from './localizedRoutes';

describe('paridade frontend × backend', () => {
  it('idiomas suportados e padrão são iguais', () => {
    expect([...SUPPORTED_LOCALES]).toEqual([...frontendLocale.SUPPORTED_LOCALES]);
    expect(DEFAULT_LOCALE).toBe(frontendLocale.DEFAULT_LOCALE);
  });

  it('mapa de rotas por idioma é igual', () => {
    expect(backendRoutes.LOCALIZED_ROUTES).toEqual(frontendRoutes.LOCALIZED_ROUTES);
    expect([...backendRoutes.ROUTE_KEYS]).toEqual([...frontendRoutes.ROUTE_KEYS]);
    expect(backendRoutes.DESTINATION_BASE_PATHS).toEqual(frontendRoutes.DESTINATION_BASE_PATHS);
  });

  it('página do destino: mesmo caminho e mesma leitura nos dois lados (D37)', () => {
    for (const path of [
      '/destinos/jericoacoara',
      '/en/destinations/prea',
      '/fr/destinations/x/y',
    ]) {
      expect(backendRoutes.parseDestinationPath(path)).toEqual(
        frontendRoutes.parseDestinationPath(path)
      );
    }
  });

  it('lista dos destinos: o endereço-base em cada idioma, igual nos dois lados (D37)', () => {
    for (const path of [
      '/destinos',
      '/destinos/',
      '/en/destinations',
      '/fr/destinations',
      '/destinos/prea',
      '/',
    ]) {
      expect(backendRoutes.parseDestinationsIndexPath(path)).toEqual(
        frontendRoutes.parseDestinationsIndexPath(path)
      );
    }
    expect(frontendRoutes.parseDestinationsIndexPath('/en/destinations')).toBe('en');
    expect(frontendRoutes.parseDestinationsIndexPath('/destinos/prea')).toBeNull();
    expect(frontendRoutes.switchLocalePath('/destinos', '', 'fr')).toBe('/fr/destinations');
    expect(frontendRoutes.resolveLocaleFromPathname('/fr/destinations')).toBe('fr');
  });
});
