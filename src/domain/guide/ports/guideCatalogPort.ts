import type { FeaturedListings } from '../types/featuredListing';
import { GuideItem } from '../types/guide';

export interface GuideCatalogSnapshot {
  items: GuideItem[];
  events: GuideItem[];
  featured: FeaturedListings;
  /** Foto de cada destino trocada pelo admin (D37 item 16); sem troca, vale a foto padrão. */
  destinationPhotos: Record<string, string>;
}

export interface GuideCatalogPort {
  subscribe(
    onUpdate: (snapshot: GuideCatalogSnapshot) => void,
    onError: (error: Error) => void
  ): () => void;
}
