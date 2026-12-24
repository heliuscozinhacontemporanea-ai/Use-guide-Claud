import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { BUTTON_SECONDARY, INPUT } from '../../../../ui/styles/controls';
import { usePartnerPayouts } from '../../hooks/usePartnerPayouts';
import type { PartnerPaymentAccount } from '../../types/payment';
import type { SaleRef } from '../../types/paymentDispute';
import type { PayoutEntryView } from '../../types/receivables';
import { PayoutEntryRow } from './PayoutEntryRow';

export function PayoutStatement({
  accounts,
  renderHelp,
  onOpenDispute,
}: {
  accounts: PartnerPaymentAccount[];
  renderHelp?: (entry: PayoutEntryView) => ReactNode;
  onOpenDispute?: (sale: SaleRef) => void;
}) {
  const { t } = useTranslation();
  const filterId = useId();
  const [accountKey, setAccountKey] = useState('');
  const { entries, loading, error, hasMore, reload, loadMore } = usePartnerPayouts(
    accountKey || undefined
  );

  return (
    <section className="space-y-3" aria-labelledby={`${filterId}-title`}>
      <div className="space-y-1">
        <h5 id={`${filterId}-title`} className="text-body font-semibold text-ink">
          {t('receivables.statement.title')}
        </h5>
        <p className="text-meta text-ink-muted">{t('receivables.statement.hint')}</p>
      </div>
      {accounts.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={filterId} className="text-meta font-semibold text-ink-muted">
            {t('receivables.statement.filterLabel')}
          </label>
          <select
            id={filterId}
            value={accountKey}
            onChange={(event) => setAccountKey(event.target.value)}
            className={cn(INPUT, 'w-auto text-control')}
          >
            <option value="">{t('receivables.statement.allAccounts')}</option>
            {accounts.map((account) => (
              <option key={account.accountKey} value={account.accountKey}>
                {account.maskedDocument}
              </option>
            ))}
          </select>
        </div>
      )}
      {error ? (
        <ListError message={t(error)} onRetry={() => void reload()} />
      ) : loading && entries.length === 0 ? (
        <ListLoading label={t('receivables.statement.loading')} />
      ) : entries.length === 0 ? (
        <ListEmpty message={t('receivables.statement.empty')} />
      ) : (
        <>
          <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {entries.map((entry) => (
              <PayoutEntryRow
                key={entry.id}
                entry={entry}
                help={renderHelp?.(entry)}
                onOpenDispute={onOpenDispute}
              />
            ))}
          </ul>
          {hasMore && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadMore()}
              className={cn(BUTTON_SECONDARY, 'w-full')}
            >
              {t('receivables.statement.loadMore')}
            </button>
          )}
        </>
      )}
    </section>
  );
}
