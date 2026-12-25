import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { formatMoneyDeduction, formatMoneyMinor } from '../../../shared/utils/money';

export interface PurchaseTotalsLine {
  key: string;
  label: string;
  amountMinor: number;
  /** Cupom: sai com o sinal de menos e em verde. */
  credit?: boolean;
}

/** Conta da compra: cada parte e o total, na ordem em que somam. */
export function PurchaseTotals({
  lines,
  totalMinor,
  className,
}: {
  lines: PurchaseTotalsLine[];
  totalMinor: number;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const row = 'flex flex-wrap items-baseline justify-between gap-x-3';
  return (
    <dl className={cn('space-y-1.5 text-control tabular-nums', className)}>
      {lines.map((line) => (
        <div key={line.key} className={cn(row, line.credit ? 'text-success' : 'text-ink-muted')}>
          <dt className="min-w-0 break-words">{line.label}</dt>
          <dd className="ml-auto whitespace-nowrap">
            {line.credit
              ? formatMoneyDeduction(line.amountMinor, i18n.language)
              : money(line.amountMinor)}
          </dd>
        </div>
      ))}
      <div className={cn(row, 'border-t border-line pt-1.5 text-body font-bold text-ink')}>
        <dt>{t('checkout.totals.total')}</dt>
        <dd className="ml-auto whitespace-nowrap">{money(totalMinor)}</dd>
      </div>
    </dl>
  );
}
