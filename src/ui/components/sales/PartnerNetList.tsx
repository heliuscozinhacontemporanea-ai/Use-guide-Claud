import { useTranslation } from 'react-i18next';
import { usePlatformFees } from '../../../shared/hooks/usePlatformFees';
import { formatMoneyMinor } from '../../../shared/utils/money';
import {
  buyerBaseOf,
  type FeeSale,
  isBelowAbsorbMinimum,
  methodPricesOf,
  partnerUnitNetMinor,
  priceMethodsFor,
} from '../../../shared/utils/platformFees';
import { PriceUnavailable } from '../purchases/PriceUnavailable';
import { StatusText } from '../StatusText';

export interface PartnerPrice {
  id: string;
  name: string;
  priceMinor: number;
}

/** O que o parceiro recebe em cada lote ou opção de preço, com quem paga a taxa escolhido (D57). */
export function PartnerNetList({
  title,
  prices,
  sale,
}: {
  title: string;
  prices: readonly PartnerPrice[];
  sale: FeeSale;
}) {
  const { t, i18n } = useTranslation();
  const { data: fees, error, retry } = usePlatformFees();
  if (prices.length === 0) return null;
  if (!fees) return error === null ? null : <PriceUnavailable onRetry={retry} />;
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const methods = priceMethodsFor(i18n.language).slice(0, 1);
  return (
    <section className="space-y-2">
      <h3 className="px-1 text-meta font-semibold text-ink-muted">{title}</h3>
      <ul className="divide-y divide-line rounded-card border border-line bg-surface">
        {prices.map(({ id, name, priceMinor }) => {
          const base = buyerBaseOf([{ priceMinor, quantity: 1 }], sale, fees);
          const tooLow = isBelowAbsorbMinimum(priceMinor, sale.mode, fees);
          return (
            <li
              key={id}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3.5"
            >
              <div className="min-w-0 grow basis-40 text-meta text-ink-muted">
                <p className="break-words text-body font-semibold text-ink">{name}</p>
                <p className="tabular-nums">
                  {t('salesPolicy.net.line', {
                    label: t('salesPolicy.net.price'),
                    amount: money(priceMinor),
                  })}
                </p>
                {methodPricesOf(base, fees, methods).map(({ method, totalMinor }) => (
                  <p key={method} className="tabular-nums">
                    {t('salesPolicy.net.line', {
                      label: t(`salesPolicy.net.buyerPays.${method}`),
                      amount: money(totalMinor),
                    })}
                  </p>
                ))}
                {tooLow && (
                  <StatusText tone="danger" className="mt-1">
                    {t('salesPolicy.serviceFee.tooLow', {
                      amount: money(fees.absorbMinPriceMinor),
                    })}
                  </StatusText>
                )}
              </div>
              {!tooLow && (
                <p className="ml-auto text-title font-bold text-success tabular-nums">
                  {money(partnerUnitNetMinor(priceMinor, sale, fees))}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
