import { describe, expect, it } from 'vitest';
import { DESTINATIONS } from '../data/destinations';
import type { GuideItem } from '../types/guide';
import { destinationCounts, scopeToDestination } from './destinationListing';

const item = (id: string, category: GuideItem['category'], location: string) =>
  ({ id, name: id, description: '', category, image: '', location }) as GuideItem;

const [jeri, prea] = DESTINATIONS;

describe('anúncios por destino (D37)', () => {
  const items = [
    item('t1', 'tour', 'Jericoacoara'),
    item('h1', 'hotel', 'Jericoacoara'),
    item('h2', 'hotel', 'Praia do Preá'),
    item('r1', 'restaurant', 'Jericoacoara'),
    item('tr1', 'transfer', 'Jericoacoara'),
    item('s1', 'sight', 'Jijoca de Jericoacoara'),
  ];
  const events = [item('e1', 'event', 'Jericoacoara')];

  it('filtra pela região do cadastro (nome ou id curto, sem acento); sem destino, tudo', () => {
    const withShortId = [...items, item('h3', 'hotel', 'prea'), item('h4', 'hotel', 'Preá')];
    expect(scopeToDestination(withShortId, prea ?? null).map((i) => i.id)).toEqual([
      'h2',
      'h3',
      'h4',
    ]);
    expect(scopeToDestination(items, null)).toHaveLength(items.length);
  });

  it('conta translados, hospedagens, experiências (com eventos) e restaurantes', () => {
    expect(jeri && destinationCounts(items, events, jeri)).toEqual({
      transfers: 1,
      stays: 1,
      experiences: 2,
      restaurants: 1,
    });
  });
});
