import type { Destination } from '../data/destinations';
import { isInDestination } from '../data/destinations';
import type { GuideItem } from '../types/guide';

/** Só os anúncios do destino; sem destino, todos ("Todos os destinos"). */
export function scopeToDestination<T extends GuideItem>(
  items: readonly T[],
  destination: Destination | null
): T[] {
  return destination ? items.filter((item) => isInDestination(item, destination)) : [...items];
}

export interface DestinationCounts {
  transfers: number;
  stays: number;
  experiences: number;
  restaurants: number;
}

/** Números de "Sua viagem completa" (D37 item 6): o que existe no destino, por tipo. */
export function destinationCounts(
  items: readonly GuideItem[],
  events: readonly GuideItem[],
  destination: Destination
): DestinationCounts {
  const here = scopeToDestination(items, destination);
  const count = (...categories: GuideItem['category'][]) =>
    here.filter((item) => categories.includes(item.category)).length;
  return {
    transfers: count('transfer'),
    stays: count('hotel'),
    experiences: count('tour', 'sight') + scopeToDestination(events, destination).length,
    restaurants: count('restaurant'),
  };
}
