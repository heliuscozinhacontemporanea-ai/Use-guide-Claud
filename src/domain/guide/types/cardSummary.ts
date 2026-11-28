/** Igual a server/shared/kernel/listingCardSummary.ts (o teste de paridade compara as unidades). */
export const CARD_PRICE_UNITS = ['person', 'group', 'vehicle', 'hour', 'ticket'] as const;
export type CardPriceUnit = (typeof CARD_PRICE_UNITS)[number];

/** "A partir de" do cartão de vitrine (D37 item 10), gravado pelo servidor; o app só mostra. */
export interface ListingCardSummary {
  fromPriceMinor: number;
  priceUnit: CardPriceUnit;
  serviceFeeIncluded: boolean;
  durationMinutes?: number;
  freeCancellationHours?: number;
}

const wholeOrUndefined = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;

/** Lê o resumo do documento; formato estranho fica sem preço, nunca com um valor inventado. */
export function parseCardSummary(raw: unknown): ListingCardSummary | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as Record<string, unknown>;
  const price = wholeOrUndefined(value.fromPriceMinor);
  const unit = CARD_PRICE_UNITS.find((candidate) => candidate === value.priceUnit);
  if (price === undefined || !unit) return undefined;
  const duration = wholeOrUndefined(value.durationMinutes);
  const freeHours = wholeOrUndefined(value.freeCancellationHours);
  return {
    fromPriceMinor: price,
    priceUnit: unit,
    serviceFeeIncluded: value.serviceFeeIncluded === true,
    ...(duration ? { durationMinutes: duration } : {}),
    ...(freeHours !== undefined ? { freeCancellationHours: freeHours } : {}),
  };
}
