import { Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { StatusText } from '../../../../ui/components/StatusText';
import { PartnerTermsCard } from '../accounts/PartnerTermsCard';
import { accountSituation } from '../accounts/paymentAccountStatus';
import { usePaymentAccounts } from './usePaymentAccounts';

/**
 * Contas de recebimento (p22): uma por CNPJ. Abre por cima do painel (D33); o toque numa conta abre a
 * página dela (`PartnerPaymentAccountPage`), com o cadastro e o saldo no Stripe.
 */
export function PartnerPaymentAccountsPage({
  nameFor,
  onOpenAccount,
}: {
  /** Nome do estabelecimento dos itens de um CNPJ, dado pela composição. */
  nameFor: (itemIds: string[]) => string | null;
  onOpenAccount: (account: { key: string; title: string }) => void;
}) {
  const { t } = useTranslation();
  const { accounts, terms, setTerms, error, loading, reload } = usePaymentAccounts();

  return (
    <div className="space-y-5">
      <p className="px-1 text-body text-ink-muted">{t('paymentAccounts.page.intro')}</p>
      {terms && !terms.accepted && <PartnerTermsCard terms={terms} onAccepted={setTerms} />}
      {loading && !accounts ? (
        <ListLoading label={t('paymentAccounts.loading')} />
      ) : error ? (
        <ListError message={t(error)} onRetry={() => void reload()} />
      ) : !accounts || accounts.length === 0 ? (
        <ListEmpty message={t('paymentAccounts.empty')} />
      ) : (
        <ListCard label={t('paymentAccounts.page.title')}>
          {accounts.map((entry) => {
            const { tone, text } = accountSituation(entry, t);
            // Sem o aceite dos termos, a conta nova não começa (D15).
            const blocked = !entry.account && !terms?.accepted;
            const title =
              entry.account?.legalName ?? nameFor(entry.itemIds) ?? entry.maskedDocument;
            const items = t('paymentAccounts.page.items', { count: entry.itemIds.length });
            return (
              <CardRow
                key={entry.accountKey}
                leading={<CardRowIcon icon={Building2} />}
                title={title}
                sub={`${entry.maskedDocument} · ${items}`}
                aside={<StatusText tone={tone}>{text}</StatusText>}
                onClick={
                  blocked ? undefined : () => onOpenAccount({ key: entry.accountKey, title })
                }
              />
            );
          })}
        </ListCard>
      )}
    </div>
  );
}
