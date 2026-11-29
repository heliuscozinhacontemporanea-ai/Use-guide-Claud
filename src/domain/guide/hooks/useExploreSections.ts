import { useMemo } from 'react';
import type { GuideItem } from '../types/guide';
import { byOrganicRank, type OrderedListing } from '../utils/featuredOrdering';

const SECTION_SIZE = 10;
const NO_PAID: ReadonlySet<string> = new Set();

interface ExploreSectionsInput {
  items: GuideItem[];
  events: GuideItem[];
}

/**
 * Itens de cada carrossel de categoria da Explorar, no máximo 10. Sem vaga paga (aprovado em
 * 2026-11-29): na Explorar, a vaga paga fica só no "Em destaque"; nas páginas e abas, continua.
 */
export function useExploreSections({ items, events }: ExploreSectionsInput) {
  return useMemo(() => {
    const sectionFor = (category: GuideItem['category']): OrderedListing => {
      // Eventos seguem a ordem de data do catálogo; as outras listas, nota e avaliações.
      const ordered =
        category === 'event'
          ? events
          : items.filter((item) => item.category === category).sort(byOrganicRank);
      return { items: ordered.slice(0, SECTION_SIZE), featuredIds: NO_PAID };
    };
    return sectionFor;
  }, [items, events]);
}
