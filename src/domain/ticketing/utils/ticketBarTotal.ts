import type { TFunction } from 'i18next';
import type { BuyerPriceState } from '../../../shared/hooks/useBuyerPrice';
import { formatMoneyMinor } from '../../../shared/utils/money';

/** O que a barra do pé diz da escolha: "2 ingressos no Pix" e o total com as taxas (D57). */
export function ticketBarTotal(
  t: TFunction,
  language: string,
  {
    totalQuantity,
    isAllFree,
    price: { price },
  }: { totalQuantity: number; isAllFree: boolean; price: BuyerPriceState }
): { label: string; total: string } {
  const units = t('checkout.units.ticket', { count: totalQuantity });
  if (isAllFree) return { label: units, total: t('ticketCheckout.free') };
  // Sem a tabela de taxas a barra não mostra um valor menor do que o cobrado.
  if (!price) return { label: units, total: '—' };
  return {
    label: t(`checkout.price.counted.${price.main.method}`, { units }),
    total: formatMoneyMinor(price.main.totalMinor, language),
  };
}
