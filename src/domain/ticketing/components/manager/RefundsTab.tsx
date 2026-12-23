import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty } from '../../../../ui/components/ListState';
import { StatusText, type StatusTone } from '../../../../ui/components/StatusText';
import type { Refund, RefundStatus, TicketOrder } from '../../types/ticketing';

const TONE: Record<RefundStatus, StatusTone> = {
  requested: 'warn',
  pending_provider: 'warn',
  approved: 'success',
  failed: 'danger',
  rejected: 'danger',
};

export function RefundsTab({
  refunds,
  orders,
  timeZone,
}: {
  refunds: Refund[];
  orders: TicketOrder[];
  timeZone?: string;
}) {
  const { t, i18n } = useTranslation();
  if (refunds.length === 0) return <ListEmpty message={t('ticketManager.refunds.empty')} />;

  return (
    <ListCard>
      {refunds.map((refund) => (
        <li key={refund.id} className="px-4 py-3.5 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-body font-semibold text-ink">
              {orders.find((order) => order.id === refund.orderId)?.code}
            </p>
            <p className="text-meta text-ink-muted break-words">{refund.reason}</p>
            <p className="text-meta text-ink-muted">
              {formatBusinessDateTime(refund.createdAt, i18n.language, timeZone)}
            </p>
            <StatusText tone={TONE[refund.status]}>
              {t(`ticketManager.refunds.status.${refund.status}`)}
            </StatusText>
          </div>
          <span className="shrink-0 text-body font-semibold text-ink tabular-nums">
            {formatMoneyMinor(refund.amountMinor, i18n.language)}
          </span>
        </li>
      ))}
    </ListCard>
  );
}
