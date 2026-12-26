import { useTranslation } from 'react-i18next';
import type { BuyerPriceState } from '../../../shared/hooks/useBuyerPrice';
import type { PurchaseQuote } from '../../../shared/hooks/usePromoCode';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { PriceUnavailable } from './PriceUnavailable';
import { PurchaseTotals, type PurchaseTotalsLine } from './PurchaseTotals';

/** Conta antes de pagar: o preço, o cupom, cada taxa e o total nas duas formas de pagar (D57). */
export function ChoiceTotals({
  label,
  state,
  promo,
}: {
  /** "2 ingressos", "3 pessoas". */
  label: string;
  state: BuyerPriceState;
  promo?: { quote: PurchaseQuote; code: string } | null;
}) {
  const { t, i18n } = useTranslation();
  const { price } = state;
  if (!price) {
    return (
      <div className="rounded-card border border-line bg-surface p-4">
        {state.failed ? (
          <PriceUnavailable onRetry={state.retry} />
        ) : (
          <p role="status" className="text-control text-ink-muted">
            {t('checkout.price.loading')}
          </p>
        )}
      </div>
    );
  }
  const { main, other } = price;
  const lines: PurchaseTotalsLine[] = [
    { key: 'items', label, amountMinor: promo?.quote.subtotalMinor ?? price.priceMinor },
  ];
  if (promo) {
    lines.push({
      key: 'promo',
      label: t('checkout.totals.promo', { code: promo.code }),
      amountMinor: promo.quote.discountMinor,
      credit: true,
    });
  }
  if (price.serviceFeeMinor > 0) {
    lines.push({
      key: 'service',
      label: t('checkout.totals.serviceFee'),
      amountMinor: price.serviceFeeMinor,
    });
  }
  lines.push({
    key: 'transaction',
    label: t(`checkout.totals.transactionFee.${main.method}`),
    amountMinor: main.transactionFeeMinor,
  });
  return (
    <div className="space-y-1.5 rounded-card border border-line bg-surface p-4">
      <PurchaseTotals lines={lines} totalMinor={main.totalMinor} />
      {other && (
        <p className="text-right text-control text-ink-muted tabular-nums">
          {t(`checkout.totals.or.${other.method}`, {
            amount: formatMoneyMinor(other.totalMinor, i18n.language),
          })}
        </p>
      )}
    </div>
  );
}
