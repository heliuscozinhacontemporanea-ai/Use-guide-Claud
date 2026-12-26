import { PROMO_MAX_PERCENT, type PromoCode } from '../types/promoCode';

export interface PromoLine {
  optionId: string;
  unitPriceMinor: number;
  quantity: number;
}

/** Divide o valor entre as unidades; os centavos que sobram ficam nas primeiras. */
function splitEvenly(totalMinor: number, quantity: number): number[] {
  const share = Math.floor(totalMinor / quantity);
  const rest = totalMinor - share * quantity;
  return Array.from({ length: quantity }, (_, index) => share + (index < rest ? 1 : 0));
}

/**
 * Desconto de cada unidade, por linha do pedido, em centavos: a taxa de serviço é calculada unidade por
 * unidade (D57). Porcentagem: por ingresso, só nos `maxTicketsPerOrder` primeiros que valem. Valor fixo:
 * uma vez por pedido, dividido entre as linhas que valem. Nunca passa de 90% do valor das linhas com
 * desconto (ingresso grátis só por cortesia).
 */
export function computePromoDiscount(
  promo: Pick<PromoCode, 'type' | 'percentage' | 'valueMinor' | 'maxTicketsPerOrder'>,
  optionIds: string[] | null,
  lines: PromoLine[]
): number[][] {
  const none = (line: PromoLine) => splitEvenly(0, line.quantity);
  const eligible = lines.map((line) => !optionIds || optionIds.includes(line.optionId));
  if (promo.type === 'percentage') {
    const percent = Math.min(promo.percentage ?? 0, PROMO_MAX_PERCENT);
    let remaining = promo.maxTicketsPerOrder ?? Number.POSITIVE_INFINITY;
    return lines.map((line, index) => {
      if (!eligible[index] || remaining <= 0) return none(line);
      const discounted = Math.min(line.quantity, remaining);
      remaining -= discounted;
      const perUnit = Math.floor((line.unitPriceMinor * percent) / 100);
      return none(line).map((_, unit) => (unit < discounted ? perUnit : 0));
    });
  }

  const subtotals = lines.map((line, index) =>
    eligible[index] ? line.unitPriceMinor * line.quantity : 0
  );
  const eligibleSubtotal = subtotals.reduce((sum, value) => sum + value, 0);
  const total = Math.min(
    promo.valueMinor ?? 0,
    Math.floor((eligibleSubtotal * PROMO_MAX_PERCENT) / 100)
  );
  if (total <= 0) return lines.map(none);
  const lastEligible = subtotals.findLastIndex((value) => value > 0);
  let allocated = 0;
  return lines.map((line, index) => {
    const subtotal = subtotals[index] ?? 0;
    if (subtotal === 0) return none(line);
    const share =
      index === lastEligible
        ? total - allocated
        : Math.floor((total * subtotal) / eligibleSubtotal);
    allocated += share;
    return splitEvenly(share, line.quantity);
  });
}
