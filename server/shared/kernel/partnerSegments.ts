/**
 * Segmentos do parceiro (D40): saem do que ele cadastrou (categorias dos anúncios e ter eventos) e
 * decidem as abas do painel. Espelho de `src/domain/partners/utils/partnerSegments.ts`, com teste de
 * paridade: o servidor devolve os segmentos na abertura do painel e o app os usa até os anúncios chegarem.
 */
export type PartnerSegment =
  | 'tours'
  | 'rentals'
  | 'transfers'
  | 'attraction'
  | 'events'
  | 'lodging'
  | 'restaurant';

export const PARTNER_SEGMENT_ORDER: readonly PartnerSegment[] = [
  'tours',
  'rentals',
  'transfers',
  'attraction',
  'events',
  'lodging',
  'restaurant',
];

export const SEGMENT_BY_CATEGORY: Readonly<Record<string, PartnerSegment>> = {
  tour: 'tours',
  rental: 'rentals',
  transfer: 'transfers',
  sight: 'attraction',
  producer: 'events',
  hotel: 'lodging',
  restaurant: 'restaurant',
};

export function partnerSegments(input: {
  categories: readonly string[];
  hasEvents: boolean;
}): PartnerSegment[] {
  const found = new Set<PartnerSegment>();
  for (const category of input.categories) {
    const segment = SEGMENT_BY_CATEGORY[category];
    if (segment) found.add(segment);
  }
  if (input.hasEvents) found.add('events');
  return PARTNER_SEGMENT_ORDER.filter((segment) => found.has(segment));
}
