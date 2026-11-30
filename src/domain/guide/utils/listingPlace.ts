import { LOCATIONS } from '../../../shared/constants/locations';
import { DESTINATIONS, isInDestination } from '../data/destinations';
import type { GuideItem } from '../types/guide';

/** Onde fica o anúncio, no cartão e na busca: o destino do Use Guide ou, fora deles, a cidade. */
export function listingPlaceName(item: GuideItem): string {
  return (
    DESTINATIONS.find((destination) => isInDestination(item, destination))?.name ??
    item.city ??
    LOCATIONS.find((location) => location.id === item.location)?.name ??
    item.location
  );
}
