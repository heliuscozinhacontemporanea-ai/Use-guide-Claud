import { describe, expect, it } from 'vitest';
import type { GuideItem } from '../types/guide';
import { byOrganicRank, placePaidSlots } from './featuredOrdering';
import { seededRandom } from './visitRandom';

const item = (id: string, rating = 0, reviewCount = 0, establishmentId?: string) =>
  ({
    id,
    name: id,
    description: '',
    category: 'hotel',
    image: '',
    location: '',
    rating,
    reviewCount,
    ...(establishmentId ? { establishmentId } : {}),
  }) as GuideItem;

const ids = (list: readonly GuideItem[]) => list.map((listing) => listing.id);

describe('placePaidSlots (D11 atualizada, espaço pago do DESIGN.md §8)', () => {
  const organic = Array.from({ length: 14 }, (_, index) => item(`o${index}`, 5 - index * 0.1));
  const paid = [item('p1', 3), item('p2', 3), item('p3', 3)];
  const all = [...organic, ...paid].sort(byOrganicRank);

  it('vagas no 1º, 7º e 13º cartão, nunca duas seguidas; o resto na ordem normal', () => {
    const ordered = placePaidSlots(all, paid, 3, seededRandom(7));
    const list = ids(ordered.items);
    const slots = [list[0], list[6], list[12]];
    expect([...slots].sort()).toEqual(['p1', 'p2', 'p3']);
    expect([...ordered.featuredIds].sort()).toEqual(['p1', 'p2', 'p3']);
    expect(list.filter((id) => id.startsWith('o'))).toEqual(ids(organic));
  });

  it('mesma semente, mesmo sorteio; sementes diferentes dão a mesma chance a todos', () => {
    const pool = [item('a', 1), item('b', 1), item('c', 1), item('d', 1)];
    const list = [...organic, ...pool];
    expect(ids(placePaidSlots(list, pool, 1, seededRandom(42)).items)).toEqual(
      ids(placePaidSlots(list, pool, 1, seededRandom(42)).items)
    );
    const firsts = new Map<string, number>();
    for (let seed = 0; seed < 800; seed++) {
      const first = placePaidSlots(list, pool, 1, seededRandom(seed)).items[0]?.id ?? '';
      firsts.set(first, (firsts.get(first) ?? 0) + 1);
    }
    expect([...firsts.keys()].sort()).toEqual(['a', 'b', 'c', 'd']);
    for (const count of firsts.values()) expect(count).toBeGreaterThan(140);
  });

  it('lista curta: vaga sem 5 cartões normais antes dela não entra e o assinante fica na ordem', () => {
    const short = [item('a', 4.5), item('p1', 3), item('p2', 3)];
    const ordered = placePaidSlots(short, [item('p1', 3), item('p2', 3)], 3, seededRandom(1));
    expect(ordered.featuredIds.size).toBe(1);
    expect(ordered.items).toHaveLength(3);
    expect(ordered.items[0]?.id).toMatch(/^p/);
  });

  it('um estabelecimento ocupa no máximo uma vaga na tela (o evento conta pelo dono)', () => {
    const hotel = item('h1', 4);
    const event = item('ev1', 0, 0, 'h1');
    for (let seed = 0; seed < 50; seed++) {
      const ordered = placePaidSlots(
        [...organic, hotel, event],
        [hotel, event],
        3,
        seededRandom(seed)
      );
      expect(ordered.featuredIds.size).toBe(1);
    }
  });

  it('sem vagas configuradas ou sem assinante, só a ordem normal', () => {
    expect(placePaidSlots(all, paid, 0, seededRandom(1)).featuredIds.size).toBe(0);
    expect(ids(placePaidSlots(organic, [], 3, seededRandom(1)).items)).toEqual(ids(organic));
  });

  it('ordem normal por nota e avaliações, sem favorecer o selo', () => {
    const list = [item('a', 4.2, 10), item('b', 4.8, 3), item('c', 4.8, 9), item('d', 3)];
    expect(ids([...list].sort(byOrganicRank))).toEqual(['c', 'b', 'a', 'd']);
  });
});
