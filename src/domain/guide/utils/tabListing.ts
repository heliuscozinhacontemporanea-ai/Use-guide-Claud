import type { RouteKey } from '../../../shared/i18n';
import { type FeaturedListings, featuredPoolOf } from '../types/featuredListing';
import type { GuideItem } from '../types/guide';
import { byOrganicRank, type OrderedListing, placePaidSlots } from './featuredOrdering';

type ListingCategory = GuideItem['category'];

/** Categorias de cada página das abas Experiências e Serviços (D37 item 7). */
export const ROUTE_CATEGORIES: Partial<Record<RouteKey, readonly ListingCategory[]>> = {
  experiences: ['tour', 'event', 'sight'],
  tours: ['tour'],
  events: ['event'],
  attractions: ['sight'],
  services: ['hotel', 'restaurant', 'transfer', 'rental'],
  stays: ['hotel'],
  restaurants: ['restaurant'],
  transfers: ['transfer'],
  rentals: ['rental'],
};

/** Ordem normal de uma categoria: eventos pela data do catálogo; o resto por nota e avaliações. */
function organicCategory(
  category: ListingCategory,
  items: readonly GuideItem[],
  events: readonly GuideItem[]
): GuideItem[] {
  if (category === 'event') return [...events];
  return items.filter((item) => item.category === category).sort(byOrganicRank);
}

/** Várias categorias juntas ("Todas", "Todos"): uma de cada, cada uma na sua ordem normal. */
function interleave(lists: readonly GuideItem[][]): GuideItem[] {
  const merged: GuideItem[] = [];
  const longest = Math.max(0, ...lists.map((list) => list.length));
  for (let index = 0; index < longest; index += 1) {
    for (const list of lists) {
      const item = list[index];
      if (item) merged.push(item);
    }
  }
  return merged;
}

/**
 * Ordem da página de uma aba ou categoria (D11 e D37): a ordem normal e, por cima, as vagas pagas
 * sorteadas na visita entre os assinantes das categorias da página (1º, 7º e 13º cartão).
 */
export function orderTabListing(
  routeKey: RouteKey,
  items: readonly GuideItem[],
  events: readonly GuideItem[],
  featured: FeaturedListings,
  random: () => number
): OrderedListing {
  const categories = ROUTE_CATEGORIES[routeKey] ?? [];
  const organic = interleave(
    categories.map((category) => organicCategory(category, items, events))
  );
  const pool = new Set(featuredPoolOf(featured, categories));
  const candidates = organic.filter((item) => pool.has(item.id));
  return placePaidSlots(organic, candidates, featured.slots, random);
}
