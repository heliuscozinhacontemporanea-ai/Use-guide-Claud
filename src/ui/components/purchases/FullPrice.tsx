import { Trans, useTranslation } from 'react-i18next';
import { type BuyerPriceInput, useBuyerPrice } from '../../../shared/hooks/useBuyerPrice';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { PriceUnavailable } from './PriceUnavailable';

/** Preço com todas as taxas: a primeira forma de pagar em destaque e a outra embaixo (D57). */
export function FullPrice({
  compact = false,
  ...input
}: Omit<BuyerPriceInput, 'quote'> & {
  /** Uma linha discreta: o que não está à venda agora. */
  compact?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { price, failed, retry } = useBuyerPrice(input);
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  if (failed) return <PriceUnavailable onRetry={retry} />;
  if (!price) {
    return (
      <p role="status" className="text-title">
        <span aria-hidden="true">&nbsp;</span>
        <span className="sr-only">{t('checkout.price.loading')}</span>
      </p>
    );
  }
  const { main, other } = price;
  if (compact) {
    return (
      <p className="text-control text-ink-muted tabular-nums">
        {t(`checkout.price.plain.${main.method}`, { amount: money(main.totalMinor) })}
      </p>
    );
  }
  return (
    <div className="space-y-0.5 tabular-nums">
      <p className="text-title font-semibold text-accent">
        <Trans
          i18nKey={`checkout.price.main.${main.method}`}
          values={{ amount: money(main.totalMinor) }}
          components={{ s: <span className="text-control font-semibold" /> }}
        />
      </p>
      <p className="text-meta text-ink-muted">
        {t('checkout.price.fees', { amount: money(main.feesMinor) })}
      </p>
      {other && (
        <p className="text-meta text-ink-muted">
          {t(`checkout.price.plain.${other.method}`, { amount: money(other.totalMinor) })}
        </p>
      )}
    </div>
  );
}
