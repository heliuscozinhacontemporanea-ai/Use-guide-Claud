import { Pencil } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinorCompact } from '../../../../shared/utils/money';
import { ListCard, ListRowButton } from '../../../../ui/components/ListRows';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import { StatTile } from '../../../../ui/components/StatTile';
import { afterSheetsClose } from '../../../../ui/components/sheet/useSheetHistory';
import { TextButton } from '../../../../ui/components/TextButton';
import { useStackPageAction } from '../../../../ui/layouts/stack/stackPageAction';
import { usePartnerEventSalesPage } from '../../hooks/usePartnerEventSalesPage';
import type { PartnerEventSales, PartnerTodayItem } from '../../types/partnerHome';
import { addBusinessDays, businessDay, sameBusinessDay } from '../../utils/agendaCalendar';
import { sessionLabel } from '../../utils/eventSalesFormat';
import type { EventGuestsRenderProps } from './PartnerCatalogSection';
import { PartnerEventLots } from './PartnerEventLots';
import { PartnerEventOrders } from './PartnerEventOrders';
import { PartnerEventReceiveSheet } from './PartnerEventReceiveSheet';

function sessionItem(sales: PartnerEventSales, session: PartnerEventSales['sessions'][number]) {
  return {
    kind: 'session',
    id: session.id,
    parentId: sales.event.id,
    establishmentIds: [],
    title: sales.event.title,
    startsAt: session.startsAt,
    endsAt: null,
    sold: session.sold,
    capacity: session.capacity,
    checkedIn: null,
    arrivedAt: null,
  } satisfies PartnerTodayItem;
}

/**
 * Página do evento (p10, p11): vendido, a receber, sessões e pedidos; a edição fica em "Editar". Abre
 * por cima do painel (D33): o título fica na barra fixa e o "Editar" é a ação da barra.
 */
export function PartnerEventPage({
  eventId,
  reloadKey,
  onEdit,
  onOpenSession,
  renderGuests,
  renderPromoters,
  onOpenCoupons,
  onOpenEarnings,
  timeZone,
}: {
  eventId: string;
  reloadKey: number;
  /** `hasSales`: com pedidos, Editar evento não oferece excluir (D27). */
  onEdit: (hasSales: boolean) => void;
  onOpenSession: (item: PartnerTodayItem) => void;
  renderGuests?: (props: EventGuestsRenderProps) => ReactNode;
  renderPromoters?: (eventId: string) => ReactNode;
  /** Cupons deste evento, na área Cupons (B1). */
  onOpenCoupons?: () => void;
  /** "Ver repasses em Ganhos", na folha da conta de "Você recebe" (A4). */
  onOpenEarnings?: () => void;
  /** Fuso do evento (D28): "hoje", "ontem" e as horas das sessões. */
  timeZone: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { data, loading, error, reload } = usePartnerEventSalesPage(eventId, reloadKey);
  const [tab, setTab] = useState<'sales' | 'guests' | 'promoters'>('sales');
  const [showReceive, setShowReceive] = useState(false);
  const now = new Date();
  const guests = tab === 'guests' && renderGuests;
  const promoters = tab === 'promoters' && renderPromoters;
  const operation = guests || promoters;
  const hasSales = (data?.ordersTotal ?? 0) > 0;
  // Em Convidados e Divulgadores, o evento está em operação: editar sai da barra (p13).
  const editInBar = useStackPageAction(
    operation
      ? null
      : { label: t('partnerCatalog.event.edit'), icon: Pencil, onClick: () => onEdit(hasSales) }
  );
  // No topo de Convidados, a próxima sessão e o vendido dela (p13).
  const next =
    data?.sessions.find((session) => new Date(session.startsAt) > now) ?? data?.sessions[0];

  const when = (iso: string) => {
    const time = formatBusinessDate(iso, locale, { hour: '2-digit', minute: '2-digit' }, timeZone);
    if (sameBusinessDay(iso, now, timeZone)) return t('partnerCatalog.event.today', { time });
    if (sameBusinessDay(iso, addBusinessDays(businessDay(now, timeZone), -1, timeZone), timeZone))
      return t('partnerCatalog.event.yesterday', { time });
    return formatBusinessDate(
      iso,
      locale,
      {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      },
      timeZone
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        {!editInBar && !operation && (
          <div className="flex justify-end">
            <TextButton tone="accent" onClick={() => onEdit(hasSales)}>
              {t('partnerCatalog.event.edit')}
            </TextButton>
          </div>
        )}
        {data &&
          (operation && next ? (
            <p className="px-1 text-meta text-ink-muted">
              {t('courtesy.header', {
                when: sessionLabel(next.startsAt, locale),
                sold: next.sold,
                capacity: next.capacity,
              })}
            </p>
          ) : (
            <p className="px-1 text-meta text-ink-muted">
              {t(`partnerCatalog.status.${data.event.status}`)} ·{' '}
              {t('partnerCatalog.event.sessions', { count: data.event.sessions })}
            </p>
          ))}
      </div>

      {(renderGuests || renderPromoters) && (
        <SegmentedControl
          label={data?.event.title ?? ''}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'sales', label: t('courtesy.tabs.sales') },
            ...(renderGuests
              ? [{ value: 'guests' as const, label: t('courtesy.tabs.guests') }]
              : []),
            ...(renderPromoters
              ? [{ value: 'promoters' as const, label: t('promoters.tab') }]
              : []),
          ]}
        />
      )}

      {loading && !data ? (
        <ListLoading label={t('partnerCatalog.event.ordersTitle')} />
      ) : error || !data ? (
        <ListError message={t('partnerCatalog.event.loadError')} onRetry={() => void reload()} />
      ) : promoters ? (
        promoters(eventId)
      ) : guests ? (
        guests({
          eventId,
          eventTitle: data.event.title,
          openSessions: data.sessions.filter(
            (session) => new Date(session.startsAt).getTime() + 6 * 3_600_000 > now.getTime()
          ),
          allSessions: data.sessions,
          onChanged: () => void reload(),
        })
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label={t('partnerCatalog.event.sold')}
              value={formatMoneyMinorCompact(data.soldMinor, locale)}
              hint={t('partnerCatalog.event.tickets', { count: data.ticketsSold })}
            />
            <StatTile
              label={t('partnerCatalog.event.receive')}
              value={formatMoneyMinorCompact(data.receiveMinor, locale)}
              hint={t('partnerCatalog.event.receiveHint')}
              action={{
                label: t('partnerCatalog.receive.title'),
                onClick: () => setShowReceive(true),
              }}
            />
          </div>
          <PartnerEventReceiveSheet
            sales={showReceive ? data : null}
            onClose={() => setShowReceive(false)}
            onOpenEarnings={
              onOpenEarnings &&
              (() => {
                setShowReceive(false);
                afterSheetsClose(onOpenEarnings);
              })
            }
          />

          {data.sessions.length > 0 && (
            <section className="space-y-3">
              <h3 className="px-1 text-title font-semibold text-ink">
                {t('partnerCatalog.event.sessionsTitle')}
              </h3>
              <ListCard>
                {data.sessions.map((session) => (
                  <ListRowButton
                    key={session.id}
                    title={sessionLabel(session.startsAt, locale)}
                    sub={[
                      t('partnerCatalog.event.sessionSold', {
                        sold: session.sold,
                        capacity: session.capacity,
                      }),
                      session.courtesies > 0 &&
                        t('courtesy.sessionGuests', { count: session.courtesies }),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    aside={
                      sameBusinessDay(session.startsAt, now, timeZone) ? (
                        <span className="shrink-0 text-meta font-semibold text-accent">
                          {t('partnerPanel.home.gate')}
                        </span>
                      ) : null
                    }
                    onClick={() => onOpenSession(sessionItem(data, session))}
                  />
                ))}
              </ListCard>
            </section>
          )}

          <PartnerEventLots sales={data} onEdit={() => onEdit(data.ordersTotal > 0)} />

          {onOpenCoupons && (
            <ListCard>
              <ListRowButton
                title={t('partnerCatalog.event.coupons')}
                sub={t('partnerCatalog.event.couponsHint')}
                onClick={onOpenCoupons}
              />
            </ListCard>
          )}

          <PartnerEventOrders
            eventId={eventId}
            reloadKey={reloadKey}
            sessions={data.sessions}
            when={when}
          />
        </>
      )}
    </div>
  );
}
