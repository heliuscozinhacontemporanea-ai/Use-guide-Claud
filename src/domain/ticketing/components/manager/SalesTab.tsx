import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { ListEmpty } from '../../../../ui/components/ListState';
import { StatTile } from '../../../../ui/components/StatTile';
import type { EventSalesAnalytics } from '../../types/ticketing';

export function SalesTab({ analytics }: { analytics: EventSalesAnalytics | null }) {
  const { t, i18n } = useTranslation();
  if (!analytics) return <ListEmpty message={t('ticketManager.sales.empty')} />;

  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const number = new Intl.NumberFormat(i18n.language);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatTile label={t('ticketManager.sales.gross')} value={money(analytics.grossSalesMinor)} />
        <StatTile
          label={t('ticketManager.sales.discounts')}
          value={money(analytics.discountsMinor)}
        />
        <StatTile
          label={t('ticketManager.sales.platformFee')}
          value={money(analytics.platformFeesMinor)}
        />
        <StatTile
          label={t('ticketManager.sales.paymentFee')}
          value={money(analytics.paymentFeesMinor)}
        />
        <StatTile label={t('ticketManager.sales.refunds')} value={money(analytics.refundsMinor)} />
        <StatTile label={t('ticketManager.sales.net')} value={money(analytics.netSalesMinor)} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile
          label={t('ticketManager.sales.paidTickets')}
          value={number.format(analytics.ticketsSold)}
        />
        <StatTile
          label={t('ticketManager.sales.freeTickets')}
          value={number.format(analytics.freeRegistrations)}
        />
        <StatTile
          label={t('ticketManager.sales.checkIns')}
          value={number.format(analytics.ticketsCheckedIn)}
        />
        <StatTile
          label={t('ticketManager.sales.paidOrders')}
          value={number.format(analytics.ordersPaid)}
        />
      </div>
    </div>
  );
}
