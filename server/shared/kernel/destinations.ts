/**
 * Destinos com curadoria do Use Guide (D37 item 5): slug da URL e nome do lugar, que não se traduz.
 * Igual a src/domain/guide/data/destinations.ts (teste de paridade).
 */
export const DESTINATIONS = [
  { slug: 'jericoacoara', name: 'Jericoacoara' },
  { slug: 'prea', name: 'Preá' },
  { slug: 'barrinha-de-baixo', name: 'Barrinha de Baixo' },
] as const;

export type DestinationSlug = (typeof DESTINATIONS)[number]['slug'];

export function destinationBySlug(slug: string): (typeof DESTINATIONS)[number] | null {
  return DESTINATIONS.find((destination) => destination.slug === slug) ?? null;
}
