import { CircleCheck, Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { useMyRefundRecoveries } from '../../hooks/myRefundRecoveriesContext';
import type { BuyerDispute } from '../../types/paymentDispute';
import { isSameSale } from '../../utils/disputeView';
import { MoneyNoticeCard } from '../MoneyNoticeCard';

/** Por que a compra parou, para quem comprou (tela d1). Encerrada a favor dela, não há o que avisar. */
export function PurchaseDisputeStatus({ dispute }: { dispute: BuyerDispute | undefined }) {
  const { t, i18n } = useTranslation();
  const { recoveries } = useMyRefundRecoveries();
  if (!dispute || dispute.status === 'kept') return null;
  if (dispute.status === 'returned') {
    // O reembolso que estava por chegar já conta esta mesma história, com os passos.
    if (recoveries.some((recovery) => isSameSale(recovery, dispute))) return null;
    return (
      <MoneyNoticeCard
        icon={CircleCheck}
        tone="text-success"
        title={t('disputes.purchase.returnedTitle')}
        lines={[
          t('disputes.purchase.returnedText', {
            amount: formatMoneyMinor(dispute.amountMinor, i18n.language),
            date: formatBusinessDay(dispute.decidedAt ?? dispute.openedAt, i18n.language),
          }),
        ]}
      />
    );
  }
  return (
    <MoneyNoticeCard
      icon={Scale}
      tone="text-warn"
      title={t('disputes.purchase.openTitle')}
      lines={[t(`disputes.purchase.open.${dispute.method}.${dispute.referenceType}`)]}
    >
      <p className="mt-2.5 text-body text-ink">{t('disputes.purchase.mistake')}</p>
    </MoneyNoticeCard>
  );
}
