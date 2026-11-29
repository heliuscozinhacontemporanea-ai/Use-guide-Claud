import { describe, expect, it } from 'vitest';
import type { FeaturedListings } from '../types/featuredListing';
import type { GuideItem } from '../types/guide';
import { orderTabListing } from './tabListing';
import { seededRandom } from './visitRandom';

const item = (id: string, category: GuideItem['category'], rating = 0): GuideItem =>
  ({
    id,
    name: id,
    description: '',
    category,
    image: '',
    location: 'Jericoacoara',
    rating,
  }) as GuideItem;

const featured = (pools: FeaturedListings['pools'], slots = 3): FeaturedListings => ({
  pools,
  slots,
});
const random = () => seededRandom(3);

describe('orderTabListing (D37 e D11 atualizada)', () => {
  const items = [
    item('t1', 'tour', 4.2),
    item('t2', 'tour', 4.9),
    item('s1', 'sight', 4.5),
    item('h1', 'hotel', 5),
  ];
  const events = [item('e1', 'event'), item('e2', 'event')];

  it('uma categoria: o assinante sorteado no 1º cartão, o resto por nota', () => {
    const { items: list, featuredIds } = orderTabListing(
      'tours',
      items,
      events,
      featured({ tour: ['t1'] }),
      random()
    );
    expect(list.map((i) => i.id)).toEqual(['t1', 't2']);
    expect([...featuredIds]).toEqual(['t1']);
  });

  it('"Todas": sorteio entre os assinantes de todas as categorias da aba; o resto alterna', () => {
    const { items: list, featuredIds } = orderTabListing(
      'experiences',
      items,
      events,
      featured({ sight: ['s1'], hotel: ['h1'] }),
      random()
    );
    // Só o atrativo concorre: o hotel é de Serviços e fica fora.
    expect([...featuredIds]).toEqual(['s1']);
    expect(list.map((i) => i.id)).toEqual(['s1', 't2', 'e1', 't1', 'e2']);
  });

  it('assinante que não está na lista (outro destino ou inativo) não entra no sorteio', () => {
    const { featuredIds } = orderTabListing(
      'services',
      items,
      events,
      featured({ hotel: ['outro-destino'] }),
      random()
    );
    expect(featuredIds.size).toBe(0);
  });

  it('serviços não trazem experiências', () => {
    const { items: list } = orderTabListing('services', items, events, featured({}), random());
    expect(list.map((i) => i.id)).toEqual(['h1']);
  });
});
