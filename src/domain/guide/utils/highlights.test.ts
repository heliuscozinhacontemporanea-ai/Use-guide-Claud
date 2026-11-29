import { describe, expect, it } from 'vitest';
import type { GuideItem } from '../types/guide';
import { orderHighlights } from './highlights';
import { seededRandom } from './visitRandom';

const item = (
  id: string,
  category: GuideItem['category'],
  rating = 0,
  reviewCount = 0
): GuideItem =>
  ({
    id,
    name: id,
    description: '',
    category,
    image: '',
    location: '',
    rating,
    reviewCount,
  }) as GuideItem;

describe('orderHighlights ("Em destaque" misto, aprovado em 2026-11-29)', () => {
  const rated = Array.from({ length: 12 }, (_, index) =>
    item(`r${index}`, index % 2 ? 'tour' : 'hotel', 5 - index * 0.1, 10)
  );
  const subscribers = [item('s1', 'restaurant'), item('s2', 'rental'), item('s3', 'transfer')];

  it('os mais bem avaliados de todas as categorias, com vagas só no 1º e no 7º cartão, e no máximo 10', () => {
    const { items, featuredIds } = orderHighlights(
      [...rated, ...subscribers, item('dica', 'tips', 5, 50)],
      [],
      { pools: { restaurant: ['s1'], rental: ['s2'], transfer: ['s3'] }, slots: 3 },
      seededRandom(9)
    );
    expect(items).toHaveLength(10);
    expect(featuredIds.size).toBe(2);
    const list = items.map((listing) => listing.id);
    expect(featuredIds.has(list[0] ?? '')).toBe(true);
    expect(featuredIds.has(list[6] ?? '')).toBe(true);
    expect(list.filter((id) => id.startsWith('r'))).toEqual(
      rated.slice(0, 8).map((listing) => listing.id)
    );
    // Dica não entra; assinante sem avaliação só aparece se for sorteado.
    expect(list).not.toContain('dica');
    expect(list.filter((id) => id.startsWith('s'))).toHaveLength(2);
  });

  it('sem assinantes nem avaliações, o carrossel fica vazio (e a seção some)', () => {
    const { items } = orderHighlights(
      [item('x', 'hotel')],
      [],
      { pools: {}, slots: 3 },
      seededRandom(1)
    );
    expect(items).toEqual([]);
  });
});
