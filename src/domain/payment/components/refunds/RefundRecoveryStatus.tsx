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
import type { BuyerRefundRecovery } from '../../types/refundRecovery';
import {
  type RefundRecoveryCard,
  refundRecoveryCard,
  refundTimeline,
} from '../../utils/refundRecoveryView';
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

/** O reembolso desta compra que não chegou: o que falta, para onde vai e cada passo (telas r1 a r3). */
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

function RecoveryBlock({ recovery }: { recovery: BuyerRefundRecovery }) {
  const { t, i18n } = useTranslation();
  const [asking, setAsking] = useState(false);
  const card = refundRecoveryCard(recovery);
  const { icon: Icon, tone } = LOOK[card];
  const title = t('refundRecovery.title');
  return (
    <section aria-label={title} className="space-y-4">
      <div className="rounded-card border border-sheet-card-line bg-sheet-card p-4">
        <h4 className={cn('flex items-start gap-2 text-title font-bold', tone)}>
          <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{t(`refundRecovery.card.${card}.title`)}</span>
        </h4>
        <p className="mt-1.5 text-body text-ink-muted [overflow-wrap:anywhere]">
          {t(`refundRecovery.card.${card}.text`, {
            amount: formatMoneyMinor(recovery.amountMinor, i18n.language),
            key: recovery.pixKey?.masked,
          })}
        </p>
        {recovery.status === 'needs_key' && (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={cn(BUTTON_PRIMARY, 'mt-4 w-full min-h-12')}
          >
            {t('refundRecovery.inform')}
          </button>
        )}
      </div>
      <div className="space-y-2">
        <h4 className="px-1 text-meta font-semibold text-ink-muted">{title}</h4>
        <Timeline items={refundTimeline(recovery, t, i18n.language)} />
      </div>
      <RefundPixKeySheet recovery={recovery} open={asking} onClose={() => setAsking(false)} />
    </section>
  );
}
