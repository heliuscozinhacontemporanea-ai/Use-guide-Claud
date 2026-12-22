import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { EmailText } from '../../../../ui/components/EmailText';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty } from '../../../../ui/components/ListState';
import { StatusText, type StatusTone } from '../../../../ui/components/StatusText';
import type { TicketOrder, TicketOrderStatus } from '../../types/ticketing';

const TONE: Record<TicketOrderStatus, StatusTone> = {
  pending_payment: 'warn',
  payment_processing: 'warn',
  paid: 'success',
  payment_failed: 'danger',
  expired: 'muted',
  canceled: 'muted',
  refund_pending: 'warn',
  partially_refunded: 'info',
  refunded: 'info',
  disputed: 'danger',
};

export function AttendeesTab({ orders, timeZone }: { orders: TicketOrder[]; timeZone?: string }) {
  const { t, i18n } = useTranslation();
  if (orders.length === 0) return <ListEmpty message={t('ticketManager.orders.empty')} />;

  return (
    <ListCard>
      {orders.map((order) => {
        const ref = t('ticketManager.orders.ref', { id: order.id.slice(0, 8) });
        return (
          <li key={order.id} className="px-4 py-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-body font-semibold text-ink break-words">
                {order.buyerSnapshot?.name ?? ref}
              </p>
              {order.buyerSnapshot && (
                <p className="text-meta text-ink-muted break-words">
                  <EmailText email={order.buyerSnapshot.email} />
                </p>
              )}
              <p className="text-meta text-ink-muted">
                {[
                  order.buyerSnapshot && ref,
                  formatBusinessDateTime(order.createdAt, i18n.language, timeZone),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <StatusText tone={TONE[order.status]}>
                {t(`ticketManager.orders.status.${order.status}`)}
              </StatusText>
            </div>
            <span className="shrink-0 text-body font-semibold text-ink tabular-nums">
              {order.totalMinor > 0
                ? formatMoneyMinor(order.totalMinor, i18n.language)
                : t('ticketLots.free')}
            </span>
          </li>
        );
      })}
    </ListCard>
  );
}
