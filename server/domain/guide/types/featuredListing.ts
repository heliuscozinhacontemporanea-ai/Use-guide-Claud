/** Listas com vagas de "Destaque" (D11): as categorias de estabelecimento do guia e os eventos. */
export const FEATURED_LISTS = [
  'hotel',
  'restaurant',
  'tour',
  'sight',
  'transfer',
  'rental',
  'events',
] as const;

export type FeaturedList = (typeof FEATURED_LISTS)[number];

/**
 * Projeção pública `featuredListings/{list}` (D11, atualizada em 2026-11-29): todos os anúncios com
 * plano em vigor da lista; o app sorteia as vagas a cada visita.
 */
export interface FeaturedListingsProjection {
  list: FeaturedList;
  listingIds: string[];
  /** Vagas pagas por tela (1º, 7º, 13º cartão…), de `FEATURED_SLOTS_PER_LIST`. */
  slots: number;
  updatedAt: string;
}
