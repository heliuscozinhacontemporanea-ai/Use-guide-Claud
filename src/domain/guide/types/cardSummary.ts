import type { FeeFamily, ServiceFeeMode } from '../../../shared/utils/platformFees';

/** Igual a server/shared/kernel/listingCardSummary.ts (o teste de paridade compara as unidades). */
export const CARD_PRICE_UNITS = ['person', 'group', 'vehicle', 'hour', 'ticket'] as const;
export type CardPriceUnit = (typeof CARD_PRICE_UNITS)[number];

/** "A partir de" do cartão de vitrine (D37 item 10), gravado pelo servidor; o app só mostra. */
export interface ListingCardSummary {
  /** Sem taxas: o app soma as do dia (D57). */
  fromPriceMinor: number;
  priceUnit: CardPriceUnit;
  feeFamily: FeeFamily;
  serviceFeeMode: ServiceFeeMode;
  /** Menor aluguel, quando a unidade é a hora. */
  minHours?: number;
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
  const { feeFamily, serviceFeeMode } = value;
  if (price === undefined || !unit) return undefined;
  if (feeFamily !== 'tickets' && feeFamily !== 'services') return undefined;
  if (serviceFeeMode !== 'pass_to_buyer' && serviceFeeMode !== 'absorb') return undefined;
  const minHours = wholeOrUndefined(value.minHours);
  const duration = wholeOrUndefined(value.durationMinutes);
  const freeHours = wholeOrUndefined(value.freeCancellationHours);
  return {
    fromPriceMinor: price,
    priceUnit: unit,
    feeFamily,
    serviceFeeMode,
    ...(minHours ? { minHours } : {}),
    ...(duration ? { durationMinutes: duration } : {}),
    ...(freeHours !== undefined ? { freeCancellationHours: freeHours } : {}),
  };
}
