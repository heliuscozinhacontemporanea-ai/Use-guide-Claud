import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../../ui/components/Dialog';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import { useMyRefundRecoveries, usePixShareOf } from '../../hooks/myRefundRecoveriesContext';
import type { SaleRef } from '../../types/paymentDispute';
import { type RenderSaleConversation, SaleDispute } from '../disputes/SaleDispute';
import { RefundRecoveryStatus } from '../refunds/RefundRecoveryStatus';

/** Venda com algo a resolver, para o parceiro: vai por Pix e pede a chave (D57), ou foi contestada (D56). */
export function SaleNoticeSheet({
  sale,
  onClose,
  renderConversation,
}: {
  sale: SaleRef | null;
  onClose: () => void;
  renderConversation: RenderSaleConversation;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="full"
      pages
      open={sale !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t('disputes.sale.title')}
    >
      {sale && (
        <SaleNotice
          key={`${sale.referenceType}:${sale.referenceId}`}
          sale={sale}
          renderConversation={renderConversation}
        />
      )}
    </Dialog>
  );
}

function SaleNotice({
  sale,
  renderConversation,
}: {
  sale: SaleRef;
  renderConversation: RenderSaleConversation;
}) {
  const { t } = useTranslation();
  const { status, reload } = useMyRefundRecoveries();
  const share = usePixShareOf()(sale);
  if (share) {
    return (
      <div className="flex flex-1 flex-col gap-4">
        <header className="space-y-1">
          <h3 className="font-display text-heading font-bold text-ink break-words">
            {share.title}
          </h3>
          {share.code && <PurchaseNumber number={share.code} />}
        </header>
        <RefundRecoveryStatus sale={sale} />
      </div>
    );
  }
  if (status === 'loading') return <ListLoading label={t('disputes.sale.loading')} />;
  return (
    <SaleDispute
      sale={sale}
      missing={
        status === 'error' ? (
          <ListError message={t('disputes.sale.loadError')} onRetry={() => void reload()} />
        ) : (
          <ListEmpty message={t('disputes.sale.missing')} />
        )
      }
      renderConversation={renderConversation}
    />
  );
}
