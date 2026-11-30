import { describe, expect, it } from 'vitest';
import { DESTINATIONS, type GuideItem } from '../../guide';
import {
  matchDestinations,
  normalizeSearchText,
  searchListings,
  suggestionTerms,
} from './searchCatalog';

const item = (id: string, name: string, extra: Partial<GuideItem> = {}) =>
  ({
    id,
    name,
    description: '',
    category: 'tour',
    image: '',
    location: 'Jericoacoara',
    ...extra,
  }) as GuideItem;

const prea = DESTINATIONS.find((destination) => destination.slug === 'prea') ?? null;

describe('busca (d23)', () => {
  it('ignora acento, caixa e espaços', () => {
    expect(normalizeSearchText('  Preá ')).toBe('prea');
  });

  it('destinos pelo nome, sem acento', () => {
    expect(matchDestinations('pre').map((d) => d.slug)).toEqual(['prea']);
    expect(matchDestinations('BARRINHA').map((d) => d.slug)).toEqual(['barrinha-de-baixo']);
    expect(matchDestinations('   ')).toEqual([]);
  });

  it('ordena pelo começo do nome, palavra do nome, etiqueta e descrição; selo e nota desempatam', () => {
    const list = [
      item('d', 'Passeio de lancha', { description: 'Saída do Preá' }),
      item('c', 'Kite', { tags: ['Preá'] }),
      item('b', 'Buggy do Preá'),
      item('a', 'Preá Kite School', { rating: 4.1 }),
      item('a2', 'Preá Pousada', { rating: 4.8 }),
      item('x', 'Lagoa Azul'),
    ];
    expect(searchListings(list, 'prea', null).map((i) => i.id)).toEqual(['a2', 'a', 'b', 'c', 'd']);
  });

  it('com destino escolhido, só os anúncios dele', () => {
    const list = [
      item('jeri', 'Buggy em Jeri', { location: 'Jericoacoara' }),
      item('prea', 'Buggy do Preá', { location: 'Praia do Preá' }),
    ];
    expect(searchListings(list, 'buggy', prea).map((i) => i.id)).toEqual(['prea']);
    expect(searchListings(list, 'buggy', null)).toHaveLength(2);
  });

  it('selo vencido não conta como verificado', () => {
    const list = [
      item('old', 'Buggy A', { isVerified: true, verifiedUntil: '2020-01-01T00:00:00.000Z' }),
      item('ok', 'Buggy B', { isVerified: true }),
    ];
    expect(searchListings(list, 'buggy', null).map((i) => i.id)).toEqual(['ok', 'old']);
  });

  it('sugestões: etiquetas mais usadas, sem repetir grafias diferentes', () => {
    const list = [
      item('1', 'A', { tags: ['Kitesurf', 'Pôr do sol'] }),
      item('2', 'B', { tags: ['kitesurf', 'Lagoa'] }),
      item('3', 'C', { tags: ['Lagoa', 'x'] }),
    ];
    expect(suggestionTerms(list)).toEqual(['Kitesurf', 'Lagoa', 'Pôr do sol']);
    expect(suggestionTerms([item('4', 'D')])).toEqual([]);
  });
});
