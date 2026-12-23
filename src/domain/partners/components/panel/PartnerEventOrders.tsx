import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parsePublicCode } from '../../../../shared/utils/publicCode';
import { ListCard, ListRowButton } from '../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { SearchInput } from '../../../../ui/components/SearchInput';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import { TextButton } from '../../../../ui/components/TextButton';
import { usePartnerEventOrders } from '../../hooks/usePartnerEventOrders';
import type { PartnerEventOrder, PartnerEventSales } from '../../types/partnerHome';
import { ORDER_TONE } from '../../utils/eventSalesFormat';
import { PartnerOrderSheet } from './PartnerOrderSheet';

/** Pedidos da página do evento (p11): busca por nome ou código, "Com reembolso" e mais páginas. */
export function PartnerEventOrders({
  eventId,
  reloadKey,
  sessions,
  when,
}: {
  eventId: string;
  reloadKey: number;
  sessions: PartnerEventSales['sessions'];
  when: (iso: string) => string;
}) {
  const { t } = useTranslation();
  const orders = usePartnerEventOrders(eventId, reloadKey);
  const [order, setOrder] = useState<PartnerEventOrder | null>(null);
  const hintId = useId();
  const filtered = orders.searching || orders.filter === 'refunds';

  const empty = orders.searching
    ? t(
        parsePublicCode(orders.query)
          ? 'partnerCatalog.event.ordersNoNumber'
          : 'partnerCatalog.event.ordersNoResults'
      )
    : orders.filter === 'refunds'
      ? t('partnerCatalog.event.ordersNoRefunds')
      : t('partnerCatalog.event.ordersEmpty');

  return (
    <section className="space-y-3">
      <h3 className="px-1 text-title font-semibold text-ink">
        {t('partnerCatalog.event.ordersTitle')}
      </h3>
      <SearchInput
        value={orders.query}
        onChange={orders.setQuery}
        label={t('partnerCatalog.event.ordersSearch')}
        placeholder={t('partnerCatalog.event.ordersSearch')}
        clearLabel={t('partnerCatalog.event.ordersClear')}
        maxLength={60}
        describedBy={orders.searching ? hintId : undefined}
      />
      <SegmentedControl
        label={t('partnerCatalog.event.ordersFilter')}
        value={orders.filter}
        onChange={orders.setFilter}
        options={[
          { value: 'all', label: t('partnerCatalog.event.ordersAll') },
          { value: 'refunds', label: t('partnerCatalog.event.ordersRefunds') },
        ]}
      />

      {orders.loading && orders.data.length === 0 ? (
        <ListLoading label={t('partnerCatalog.event.ordersTitle')} />
      ) : orders.error && orders.data.length === 0 ? (
        <ListError
          message={t('partnerCatalog.event.ordersError')}
          onRetry={() => void orders.reload()}
        />
      ) : orders.data.length === 0 ? (
        <ListEmpty message={empty} />
      ) : (
        <>
          {filtered && (
            <p className="px-1 text-meta text-ink-muted" aria-live="polite">
              {t('partnerCatalog.event.ordersFound', { count: orders.total })}
            </p>
          )}
          <ListCard>
            {orders.data.map((row) => (
              <ListRowButton
                key={row.id}
                title={`${row.buyerName ?? t('partnerCatalog.event.buyer')} · ${t(
                  'partnerCatalog.event.tickets',
                  { count: row.tickets }
                )}`}
                sub={[
                  row.code,
                  row.promoterUsername
                    ? t('partnerCatalog.event.viaPromoter', { username: row.promoterUsername })
                    : when(row.createdAt),
                ].join(' · ')}
                status={{
                  tone: ORDER_TONE[row.status],
                  text: t(`partnerCatalog.event.status.${row.status}`),
                }}
                onClick={() => setOrder(row)}
              />
            ))}
          </ListCard>
          {orders.error && (
            <ListError
              message={t('partnerCatalog.event.ordersError')}
              onRetry={() => void orders.loadMore()}
            />
          )}
          {orders.hasMore && !orders.error && (
            <div className="flex justify-center">
              <TextButton
                tone="accent"
                disabled={orders.loadingMore}
                onClick={() => void orders.loadMore()}
              >
                {orders.loadingMore
                  ? t('partnerCatalog.event.ordersLoading')
                  : t('partnerCatalog.event.ordersMore', {
                      count: orders.total - orders.data.length,
                    })}
              </TextButton>
            </div>
          )}
        </>
      )}
      {orders.searching && (
        <p id={hintId} className="px-1 text-meta text-ink-muted">
          {t('partnerCatalog.event.ordersHint')}
        </p>
      )}

      <PartnerOrderSheet
        order={order}
        session={sessions.find((session) => session.id === order?.occurrenceId)}
        onClose={() => setOrder(null)}
      />
    </section>
  );
}
