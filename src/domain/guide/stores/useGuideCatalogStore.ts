import { create } from 'zustand';
import { subscribeGuideCatalog } from '../factory';
import { type FeaturedListings, NO_FEATURED } from '../types/featuredListing';
import { GuideItem } from '../types/guide';

interface GuideCatalogState {
  items: GuideItem[];
  events: GuideItem[];
  featured: FeaturedListings;
  destinationPhotos: Record<string, string>;
  loading: boolean;
  /** Chave de tradução do erro (AGENTS.md §12.5); a tela traduz. */
  error: string | null;
  subscriberCount: number;
  catalogUnsubscribe: (() => void) | null;
  acquire: () => () => void;
  retry: () => void;
}

const CATALOG_LOAD_ERROR = 'explore.loadError';

type SetCatalog = (partial: Partial<GuideCatalogState>) => void;

function openCatalog(set: SetCatalog) {
  return subscribeGuideCatalog(
    ({ items, events, featured, destinationPhotos }) => {
      set({ items, events, featured, destinationPhotos, loading: false, error: null });
    },
    (error) => {
      console.error('[GuideCatalogStore]', error);
      set({ loading: false, error: CATALOG_LOAD_ERROR });
    }
  );
}

export const useGuideCatalogStore = create<GuideCatalogState>((set, get) => ({
  items: [],
  events: [],
  featured: NO_FEATURED,
  destinationPhotos: {},
  loading: true,
  error: null,
  subscriberCount: 0,
  catalogUnsubscribe: null,

  acquire: () => {
    const current = get();
    set({ subscriberCount: current.subscriberCount + 1 });

    if (current.subscriberCount === 0) {
      // Assinado de novo (a pessoa voltou a uma tela do guia): o que já chegou continua na tela,
      // sem piscar o skeleton (P15, P23).
      set({
        loading: current.items.length === 0 && current.events.length === 0,
        error: null,
      });
      set({ catalogUnsubscribe: openCatalog(set) });
    }

    let released = false;
    return () => {
      if (released) {
        return;
      }
      released = true;
      const state = get();
      const nextCount = Math.max(0, state.subscriberCount - 1);

      if (nextCount === 0) {
        state.catalogUnsubscribe?.();
        set({ subscriberCount: 0, catalogUnsubscribe: null });
        return;
      }

      set({ subscriberCount: nextCount });
    };
  },

  retry: () => {
    const current = get();
    current.catalogUnsubscribe?.();
    set({
      items: [],
      events: [],
      featured: NO_FEATURED,
      destinationPhotos: {},
      loading: true,
      error: null,
      catalogUnsubscribe: null,
    });

    if (current.subscriberCount > 0) {
      set({ catalogUnsubscribe: openCatalog(set) });
    }
  },
}));
