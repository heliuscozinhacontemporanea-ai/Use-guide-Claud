import { Building2, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusText } from '../../../../ui/components/StatusText';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import type { PartnerPaymentAccount } from '../../types/payment';
import { accountStatusKey, accountStatusTone } from './paymentAccountStatus';

export function PaymentAccountCard({
  entry,
  onOpen,
  startBlocked = false,
}: {
  entry: PartnerPaymentAccount;
  onOpen: (entry: PartnerPaymentAccount) => void;
  /** Sem o aceite dos termos do parceiro, a conta nova não começa (D15). */
  startBlocked?: boolean;
}) {
  const { t } = useTranslation();
  const status = accountStatusKey(entry);
  const dueCount = entry.account?.requirementsDueCount ?? 0;
  const action = status === 'notStarted' ? 'start' : status === 'ready' ? 'manage' : 'continue';

  return (
    <article className="p-4 rounded-card bg-surface border border-line space-y-3">
      <div className="flex items-start gap-3">
        <Building2 size={20} className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-control font-semibold text-ink tabular-nums break-all">
            {entry.maskedDocument}
          </p>
          <p className="text-meta text-ink-muted">
            {t('paymentAccounts.listings', { count: entry.itemIds.length })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusText tone={accountStatusTone(status)}>
          {t(`paymentAccounts.status.${status}`)}
        </StatusText>
        {dueCount > 0 && status !== 'ready' && (
          <span className="text-meta text-ink-muted">
            {t('paymentAccounts.requirements', { count: dueCount })}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => onOpen(entry)}
        disabled={startBlocked && status === 'notStarted'}
        className={`${BUTTON_PRIMARY} w-full flex items-center justify-center gap-2`}
      >
        {t(`paymentAccounts.actions.${action}`)}
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </article>
  );
}
