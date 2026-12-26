import { useTranslation } from 'react-i18next';
import { textFor } from '../../../shared/utils/localizedText';
import {
  type PaymentQuote,
  type PurchaseCheckout,
  purchaseWhenLine,
} from '../../../shared/utils/purchaseCheckout';
import { PurchaseTotals, type PurchaseTotalsLine } from './PurchaseTotals';

/** O que está sendo pago: nome, data na hora do lugar, quantidade e a conta da forma escolhida (D57). */
export function PurchaseSummaryCard({
  checkout,
  method,
  quote,
}: {
  checkout: PurchaseCheckout;
  method: 'pix' | 'card';
  quote: PaymentQuote;
}) {
  const { t, i18n } = useTranslation();
  const { unit, discountMinor, serviceFeeMinor } = checkout;

  const lines: PurchaseTotalsLine[] = [];
  if (unit === 'ticket') {
    // O ingresso aparece num valor só, já com o cupom conferido no passo anterior.
    lines.push({
      key: 'tickets',
      label: t('checkout.units.ticket', { count: checkout.quantity }),
      amountMinor: checkout.subtotalMinor - discountMinor,
    });
  } else {
    checkout.lines.forEach((line, index) => {
      const label = textFor(line.label, i18n.language);
      lines.push({
        key: `line-${index}`,
        label: label
          ? t('checkout.totals.line', { count: line.quantity, label })
          : t(`checkout.units.${unit}`, { count: line.quantity }),
        amountMinor: line.quantity * line.unitAmountMinor,
      });
    });
    if (discountMinor > 0) {
      lines.push({
        key: 'discount',
        label: t('checkout.totals.discount'),
        amountMinor: discountMinor,
        credit: true,
      });
    }
  }
  if (serviceFeeMinor > 0) {
    lines.push({
      key: 'fee',
      label: t('checkout.totals.serviceFee'),
      amountMinor: serviceFeeMinor,
    });
  }

  lines.push({
    key: 'transaction',
    label: t(`checkout.totals.transactionFee.${method}`),
    amountMinor: quote.transactionFeeMinor,
  });

  return (
    <section
      aria-label={checkout.title}
      className="space-y-3 rounded-card border border-line bg-surface p-4"
    >
      <div className="space-y-0.5">
        <h2 className="break-words text-title font-semibold text-ink">{checkout.title}</h2>
        <p className="text-meta text-ink-muted">{purchaseWhenLine(t, checkout, i18n.language)}</p>
      </div>
      <PurchaseTotals lines={lines} totalMinor={quote.totalMinor} />
    </section>
  );
}
