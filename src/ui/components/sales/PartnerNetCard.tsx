import { useTranslation } from 'react-i18next';
import { usePlatformFees } from '../../../shared/hooks/usePlatformFees';
import { formatMoneyMinor } from '../../../shared/utils/money';
import {
  buyerBaseOf,
  type FeeSale,
  isBelowAbsorbMinimum,
  methodPricesOf,
  partnerUnitNetMinor,
  unitServiceFeeMinor,
} from '../../../shared/utils/platformFees';
import { PriceUnavailable } from '../purchases/PriceUnavailable';
import { StatusText } from '../StatusText';

/** O que o parceiro recebe por um preço, com a taxa e o que o comprador paga (D57). */
export function PartnerNetCard({
  title,
  priceMinor,
  sale,
}: {
  title: string;
  priceMinor: number;
  sale: FeeSale;
}) {
  const { t, i18n } = useTranslation();
  const { data: fees, error, retry } = usePlatformFees();
  if (!fees) return error === null ? null : <PriceUnavailable onRetry={retry} />;
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const absorbed = sale.mode === 'absorb';
  const feeMinor = unitServiceFeeMinor(priceMinor, sale.family, fees);
  const buyer = methodPricesOf(buyerBaseOf([{ priceMinor, quantity: 1 }], sale, fees), fees, [
    'pix',
    'card',
  ]);
  const lines = [
    { key: 'price', label: t('salesPolicy.net.price'), value: money(priceMinor) },
    {
      key: 'fee',
      label: t(absorbed ? 'salesPolicy.net.feeByPartner' : 'salesPolicy.net.feeByBuyer'),
      value: absorbed ? `− ${money(feeMinor)}` : money(feeMinor),
    },
    ...buyer.map(({ method, totalMinor }) => ({
      key: method,
      label: t(`salesPolicy.net.buyerPays.${method}`),
      value: money(totalMinor),
    })),
  ];
  return (
    <section
      aria-live="polite"
      className="space-y-2 rounded-card border border-line bg-surface p-4"
    >
      {isBelowAbsorbMinimum(priceMinor, sale.mode, fees) ? (
        <StatusText tone="danger">
          {t('salesPolicy.serviceFee.tooLow', { amount: money(fees.absorbMinPriceMinor) })}
        </StatusText>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-body font-semibold text-ink">{title}</h3>
            <p className="ml-auto text-title font-bold text-success tabular-nums">
              {money(partnerUnitNetMinor(priceMinor, sale, fees))}
            </p>
          </div>
          <dl className="space-y-1 border-t border-line pt-2 text-control">
            {lines.map(({ key, label, value }) => (
              <div key={key} className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="ml-auto text-ink tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
