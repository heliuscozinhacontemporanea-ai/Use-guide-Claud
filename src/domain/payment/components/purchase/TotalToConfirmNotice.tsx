import { Globe, ReceiptText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import type { TotalToConfirm } from '../../hooks/usePurchasePayment';

/** O total subiu: nada foi cobrado, e o aviso toma o foco para ser lido antes do novo "Pagar" (D57). */
export function TotalToConfirmNotice({
  total,
  previousFeeMinor,
}: {
  total: TotalToConfirm;
  previousFeeMinor: number;
}) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const Icon = total.foreignCard ? Globe : ReceiptText;
  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="flex items-start gap-3 rounded-card border border-warn-line bg-warn-soft p-4 outline-none"
    >
      <Icon size={20} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        <p className="text-body font-semibold text-ink">
          {t(total.foreignCard ? 'checkout.foreignCard.title' : 'checkout.totalChanged.title')}
        </p>
        <p className="text-control text-ink-muted">
          {total.foreignCard
            ? t('checkout.foreignCard.text', {
                from: money(previousFeeMinor),
                to: money(total.transactionFeeMinor),
              })
            : t('checkout.totalChanged.text', { amount: money(total.totalMinor) })}
        </p>
      </div>
    </section>
  );
}
