import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { BUTTON_SECONDARY, INPUT } from '../../../../ui/styles/controls';
import { usePixShareOf } from '../../hooks/myRefundRecoveriesContext';
import { usePartnerPayouts } from '../../hooks/usePartnerPayouts';
import type { PartnerPaymentAccount } from '../../types/payment';
import type { SaleRef } from '../../types/paymentDispute';
import type { PayoutEntryView } from '../../types/receivables';
import { PayoutEntryRow } from './PayoutEntryRow';
import { PayoutSaleSheet } from './PayoutSaleSheet';
import { noticeSaleOf } from './payoutStatus';

export function PayoutStatement({
  accounts,
  renderHelp,
  onOpenSale,
}: {
  accounts: PartnerPaymentAccount[];
  renderHelp?: (entry: PayoutEntryView) => ReactNode;
  onOpenSale?: (sale: SaleRef) => void;
}) {
  const { t } = useTranslation();
  const filterId = useId();
  const [accountKey, setAccountKey] = useState('');
  const [sale, setSale] = useState<PayoutEntryView | null>(null);
  const { entries, loading, error, hasMore, reload, loadMore } = usePartnerPayouts(
    accountKey || undefined
  );
  const pixShareOf = usePixShareOf();
  // A contestada e a que vai por Pix abrem a tela delas, que já diz o que acontece com o valor (D56, D57).
  const openSale = (entry: PayoutEntryView) => {
    const pending = noticeSaleOf(entry, pixShareOf(entry)?.status);
    if (pending && onOpenSale) onOpenSale(pending);
    else setSale(entry);
  };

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
          <ListCard label={t('receivables.statement.title')}>
            {entries.map((entry) => (
              <PayoutEntryRow
                key={entry.id}
                entry={entry}
                pix={pixShareOf(entry)?.status}
                onOpen={() => openSale(entry)}
              />
            ))}
          </ListCard>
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
      <PayoutSaleSheet entry={sale} onClose={() => setSale(null)} renderHelp={renderHelp} />
    </section>
  );
}
