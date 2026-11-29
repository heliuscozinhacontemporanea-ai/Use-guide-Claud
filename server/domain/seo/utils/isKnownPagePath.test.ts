import { describe, expect, it } from 'vitest';
import type { SeoContentPort } from '../ports/seoContentPort';
import { SitemapService } from '../services/sitemapService';
import { isKnownPagePath } from './isKnownPagePath';

describe('isKnownPagePath', () => {
  it('aceita as páginas do app em todos os idiomas e as rotas fora do mapa', () => {
    for (const path of [
      '/',
      '/eventos',
      '/en/events',
      '/fr/evenements',
      '/eventos/',
      '/admin',
      '/conta/acao',
      '/checkout/result',
    ]) {
      expect(isKnownPagePath(path)).toBe(true);
    }
  });

  it('aceita a lista de destinos e os destinos da curadoria nos 3 idiomas', () => {
    for (const path of [
      '/destinos',
      '/destinos/',
      '/en/destinations',
      '/fr/destinations',
      '/destinos/jericoacoara',
      '/en/destinations/prea',
      '/fr/destinations/barrinha-de-baixo/',
    ]) {
      expect(isKnownPagePath(path)).toBe(true);
    }
  });

  it('recusa caminhos que não existem, inclusive destino fora da curadoria', () => {
    for (const path of [
      '/reset-password',
      '/evento',
      '/en/qualquer-coisa',
      '/toString',
      '/__proto__',
      '/destinos/outro-lugar',
      '/en/destinations/toString',
      '/destinos/prea/praia',
    ]) {
      expect(isKnownPagePath(path)).toBe(false);
    }
  });

  it('toda URL do sitemap responde como página conhecida (status 200)', async () => {
    const content: SeoContentPort = {
      getGuideItem: async () => null,
      getEvent: async () => null,
      listIndexableEntries: async () => [{ id: 'abc', category: 'restaurant' }],
    };
    const xml = await new SitemapService(content).renderXml();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => new URL(match[1] as string).pathname
    );
    expect(paths.length).toBeGreaterThan(40);
    expect(paths.filter((path) => !isKnownPagePath(path))).toEqual([]);
  });
});
