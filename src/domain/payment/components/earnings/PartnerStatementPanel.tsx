import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import type { SaleRef } from '../../types/paymentDispute';
import type { PayoutEntryView } from '../../types/receivables';
import { PayoutStatement } from '../receivables/PayoutStatement';
import { usePaymentAccounts } from './usePaymentAccounts';

/** Extrato por venda (aba Extrato de Ganhos), com o filtro por CNPJ que já existia. */
export function PartnerStatementPanel({
  renderHelp,
  onOpenDispute,
}: {
  /** Slot da composição para "Pedir ajuda" com um repasse (D54, P1). */
  renderHelp?: (entry: PayoutEntryView) => ReactNode;
  /** Abre a venda contestada no banco (D56). */
  onOpenDispute?: (sale: SaleRef) => void;
}) {
  const { t } = useTranslation();
  const { accounts, loading, error, reload } = usePaymentAccounts();
  if (loading && !accounts) return <ListLoading label={t('paymentAccounts.loading')} />;
  if (error) return <ListError message={t(error)} onRetry={() => void reload()} />;
  return (
    <PayoutStatement
      accounts={accounts ?? []}
      renderHelp={renderHelp}
      onOpenDispute={onOpenDispute}
    />
  );
}
