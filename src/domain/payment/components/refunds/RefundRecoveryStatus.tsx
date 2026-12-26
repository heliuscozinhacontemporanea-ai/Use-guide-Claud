import {
  CircleAlert,
  CircleCheck,
  Clock,
  type LucideIcon,
  RefreshCw,
  Scale,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { Timeline } from '../../../../ui/components/Timeline';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { useMyRefundRecoveries } from '../../hooks/myRefundRecoveriesContext';
import type { MyRefundRecovery } from '../../types/refundRecovery';
import {
  type RefundRecoveryCard,
  recipientContext,
  refundRecoveryCard,
  refundTimeline,
} from '../../utils/refundRecoveryView';
import { MoneyNoticeCard } from '../MoneyNoticeCard';
import { RefundPixKeySheet } from './RefundPixKeySheet';

const LOOK: Record<RefundRecoveryCard, { icon: LucideIcon; tone: string }> = {
  needs_key: { icon: CircleAlert, tone: 'text-warn' },
  key_again: { icon: CircleAlert, tone: 'text-warn' },
  pix_on_way: { icon: Send, tone: 'text-info' },
  retrying: { icon: RefreshCw, tone: 'text-info' },
  delayed: { icon: Clock, tone: 'text-info' },
  paid_by_pix: { icon: CircleCheck, tone: 'text-success' },
  refunded: { icon: CircleCheck, tone: 'text-success' },
  settled_by_dispute: { icon: Scale, tone: 'text-ink' },
};

/** O dinheiro desta compra que não chegou: o que falta, para onde vai e cada passo (telas r1 a r3). */
export function RefundRecoveryStatus({
  sale,
}: {
  sale: { referenceType: string; referenceId: string };
}) {
  const { recoveries } = useMyRefundRecoveries();
  return recoveries
    .filter(
      (recovery) =>
        recovery.referenceType === sale.referenceType && recovery.referenceId === sale.referenceId
    )
    .map((recovery) => <RecoveryBlock key={recovery.id} recovery={recovery} />);
}

function RecoveryBlock({ recovery }: { recovery: MyRefundRecovery }) {
  const { t, i18n } = useTranslation();
  const [asking, setAsking] = useState(false);
  const card = refundRecoveryCard(recovery);
  const partner = recipientContext(recovery);
  const title = t('refundRecovery.title', partner);
  return (
    <section aria-label={title} className="space-y-4">
      <MoneyNoticeCard
        {...LOOK[card]}
        title={t(`refundRecovery.card.${card}.title`, partner)}
        lines={[
          t(`refundRecovery.card.${card}.text`, {
            amount: formatMoneyMinor(recovery.amountMinor, i18n.language),
            key: recovery.pixKey?.masked,
            ...partner,
          }),
        ]}
      >
        {recovery.status === 'needs_key' && (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={cn(BUTTON_PRIMARY, 'mt-4 w-full min-h-12')}
          >
            {t('refundRecovery.inform')}
          </button>
        )}
      </MoneyNoticeCard>
      <div className="space-y-2">
        <h4 className="px-1 text-meta font-semibold text-ink-muted">{title}</h4>
        <Timeline items={refundTimeline(recovery, t, i18n.language)} />
      </div>
      <RefundPixKeySheet recovery={recovery} open={asking} onClose={() => setAsking(false)} />
    </section>
  );
}
