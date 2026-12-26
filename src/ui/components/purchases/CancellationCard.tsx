import { useTranslation } from 'react-i18next';
import type { CancellationStep } from '../../../shared/utils/cancellationSteps';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { cancelUntilLabel } from '../../../shared/utils/purchaseCheckout';

/** "Se você cancelar": quanto volta e até quando, com os valores e as datas desta compra (D57). */
export function CancellationCard({
  steps,
  unit,
  timeZone,
}: {
  steps: readonly CancellationStep[];
  unit: 'tickets' | 'booking';
  timeZone?: string;
}) {
  const { t, i18n } = useTranslation();
  return (
    <section className="space-y-1 rounded-card border border-sheet-card-line bg-sheet-card p-4">
      <h4 className="text-body font-semibold text-ink">{t('purchases.cancellation.title')}</h4>
      <ul className="space-y-1 text-control text-ink-muted">
        {steps.map(({ until, refundMinor, returns, percent }, index) => {
          const when = index === 0 ? 'first' : 'next';
          return (
            <li key={until}>
              {t(
                returns === 'price'
                  ? `purchases.cancellation.${when}.${unit}`
                  : `purchases.cancellation.${when}.${returns}`,
                {
                  time: cancelUntilLabel(until, i18n.language, timeZone ?? null),
                  amount: formatMoneyMinor(refundMinor, i18n.language),
                  percent,
                }
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
