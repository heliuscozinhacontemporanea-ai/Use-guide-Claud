import { useTranslation } from 'react-i18next';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { PartnerTermsCard } from '../accounts/PartnerTermsCard';
import { PaymentAccountWorkspace } from '../accounts/PaymentAccountWorkspace';
import { usePaymentAccounts } from './usePaymentAccounts';

/**
 * Uma conta de recebimento (um CNPJ), aberta por cima das contas (D33): cadastro e saldos no Stripe. O aviso de
 * pendência abre direto aqui (D56), então os termos novos do parceiro também são aceitos nesta página (D15).
 */
export function PartnerPaymentAccountPage({
  accountKey,
  onReload,
}: {
  accountKey: string;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const { accounts, terms, setTerms, error, loading, reload } = usePaymentAccounts();
  const entry = accounts?.find((account) => account.accountKey === accountKey) ?? null;

  if (loading && !accounts) return <ListLoading label={t('paymentAccounts.loading')} />;
  if (error || !entry) {
    return (
      <ListError message={t(error ?? 'paymentAccounts.empty')} onRetry={() => void reload()} />
    );
  }
  if (terms && !terms.accepted) return <PartnerTermsCard terms={terms} onAccepted={setTerms} />;
  return (
    <PaymentAccountWorkspace
      entry={entry}
      onOnboardingExit={() => void reload()}
      onReload={onReload}
    />
  );
}
