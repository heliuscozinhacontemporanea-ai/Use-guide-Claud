import { type FeaturedListings, featuredPoolOf } from '../types/featuredListing';
import type { GuideItem } from '../types/guide';
import { byOrganicRank, type OrderedListing, placePaidSlots } from './featuredOrdering';

const HIGHLIGHT_CATEGORIES: readonly GuideItem['category'][] = [
  'tour',
  'event',
  'sight',
  'hotel',
  'restaurant',
  'transfer',
  'rental',
];
const RAIL_SIZE = 10;
// Num carrossel de 10, cabem as vagas do 1º e do 7º cartão (DESIGN.md §8).
const RAIL_PAID_SLOTS = 2;

/**
 * "Em destaque" da Explorar (D37, aprovado em 2026-11-29): os mais bem avaliados de todas as
 * categorias, com as vagas pagas do 1º e do 7º cartão sorteadas entre todos os assinantes. Quem ainda
 * não tem avaliação só aparece se for sorteado para uma vaga.
 */
export function orderHighlights(
  items: readonly GuideItem[],
  events: readonly GuideItem[],
  featured: FeaturedListings,
  random: () => number
): OrderedListing {
  const all = [...items, ...events].filter((item) => HIGHLIGHT_CATEGORIES.includes(item.category));
  const rated = all.filter((item) => (item.reviewCount ?? 0) > 0).sort(byOrganicRank);
  const pool = new Set(featuredPoolOf(featured, HIGHLIGHT_CATEGORIES));
  const candidates = all.filter((item) => pool.has(item.id));
  const ordered = placePaidSlots(
    rated,
    candidates,
    Math.min(featured.slots, RAIL_PAID_SLOTS),
    random
  );
  return { ...ordered, items: ordered.items.slice(0, RAIL_SIZE) };
}
