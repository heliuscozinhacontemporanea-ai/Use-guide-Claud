import type { FeeFamily, ServiceFeeMode } from './platformFees';

/** Unidade do "a partir de" no cartão de vitrine (D37 item 10); igual à do app (teste de paridade). */
export const CARD_PRICE_UNITS = ['person', 'group', 'vehicle', 'hour', 'ticket'] as const;
export type CardPriceUnit = (typeof CARD_PRICE_UNITS)[number];

/**
 * Resumo do cartão de vitrine (D37 item 10, DESIGN.md §8), gravado pelo servidor no anúncio e no evento
 * publicados. Classe pública (§7.6): é o preço exibido. As taxas não ficam gravadas: o app soma a tabela do
 * dia ao preço (D57), e uma mudança de taxa vale na hora em todos os cartões.
 */
export interface ListingCardSummary {
  /** Preço de uma unidade, sem taxas. */
  fromPriceMinor: number;
  priceUnit: CardPriceUnit;
  feeFamily: FeeFamily;
  serviceFeeMode: ServiceFeeMode;
  /** Menor aluguel, quando a unidade é a hora: a taxa é por veículo, e não por hora. */
  minHours?: number;
  durationMinutes?: number;
  freeCancellationHours?: number;
}

/**
 * O resumo da opção mais barata para o comprador; empate fica com a primeira (a ordem que o parceiro
 * cadastrou). `buyerPriceOf`: o preço com a taxa de serviço, porque quem a paga muda de oferta para oferta.
 */
export function cheapestCardSummary(
  candidates: readonly ListingCardSummary[],
  buyerPriceOf: (summary: ListingCardSummary) => number
): ListingCardSummary | null {
  let best: { summary: ListingCardSummary; price: number } | null = null;
  for (const summary of candidates) {
    const price = buyerPriceOf(summary);
    if (!best || price < best.price) best = { summary, price };
  }
  return best?.summary ?? null;
}

/** Confere o resumo antes de gravar: dinheiro em centavos inteiros e prazos inteiros (§1, §8.5). */
export function isValidCardSummary(summary: ListingCardSummary): boolean {
  const whole = (value: number | undefined) =>
    value === undefined || (Number.isSafeInteger(value) && value >= 0);
  return (
    Number.isSafeInteger(summary.fromPriceMinor) &&
    summary.fromPriceMinor >= 0 &&
    whole(summary.minHours) &&
    whole(summary.durationMinutes) &&
    whole(summary.freeCancellationHours)
  );
}
