import type { GuideItem } from './guide';

/**
 * Projeção pública `featuredListings/{lista}` gravada pelo job diário do backend (D11, atualizada em
 * 2026-11-29): todos os anúncios com plano em vigor de cada lista e as vagas pagas por tela. O app
 * sorteia as vagas a cada visita.
 */
export interface FeaturedListings {
  pools: Partial<Record<FeaturedListKey, string[]>>;
  /** Vagas pagas por tela de lista (1º, 7º, 13º cartão…). */
  slots: number;
}

export const NO_FEATURED: FeaturedListings = { pools: {}, slots: 0 };

export type FeaturedListKey =
  | 'hotel'
  | 'restaurant'
  | 'tour'
  | 'sight'
  | 'transfer'
  | 'rental'
  | 'events';

const LIST_BY_CATEGORY: Partial<Record<GuideItem['category'], FeaturedListKey>> = {
  hotel: 'hotel',
  restaurant: 'restaurant',
  tour: 'tour',
  sight: 'sight',
  transfer: 'transfer',
  rental: 'rental',
  event: 'events',
};

/** Lista do destaque da categoria; dicas e perfis de produtor não têm vagas. */
export function featuredListKeyOf(category: GuideItem['category']): FeaturedListKey | null {
  return LIST_BY_CATEGORY[category] ?? null;
}

/** Assinantes de várias categorias juntas (abas "Todas" e "Todos", "Em destaque"). */
export function featuredPoolOf(
  featured: FeaturedListings,
  categories: readonly GuideItem['category'][]
): string[] {
  return categories.flatMap((category) => {
    const key = featuredListKeyOf(category);
    return key ? (featured.pools[key] ?? []) : [];
  });
}
