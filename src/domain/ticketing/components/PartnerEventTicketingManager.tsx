import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import type { PlaceTime } from '../../../shared/utils/placeTime';
import type { ServiceFeeMode } from '../../../shared/utils/platformFees';
import { FilterPills } from '../../../ui/components/FilterPills';
import { ListLoading } from '../../../ui/components/ListState';
import { useEventOccurrences } from '../../events';
import { usePartnerEventSales } from '../hooks/usePartnerEventSales';
import { useTicketLotForm } from '../hooks/useTicketLotForm';
import { useManagementTicketTypes } from '../hooks/useTicketTypes';
import { AttendeesTab } from './manager/AttendeesTab';
import { CheckInTab } from './manager/CheckInTab';
import { LotsTab } from './manager/LotsTab';
import { ManagerTabBar } from './manager/ManagerTabBar';
import type { ManagerFeedback } from './manager/managerFeedback';
import type { ManagerTab } from './manager/managerTabs';
import { RefundsTab } from './manager/RefundsTab';
import { SalesTab } from './manager/SalesTab';
import { SessionActions } from './manager/SessionActions';

interface PartnerEventTicketingManagerProps {
  eventListingId: string;
  asAdmin?: boolean;
  /** Montado pela composição com a conta do CNPJ do estabelecimento do evento (D14). */
  accountNotice?: ReactNode;
  /** Recebimentos, montado pela composição; sem ele a aba Financeiro não aparece. */
  financePanel?: ReactNode;
  /**
   * Só ingressos e lotes (Editar evento do parceiro, p18): vendas, pedidos e portaria ficam na
   * página do evento e a sessão é adiada ou cancelada pela folha da sessão (D27).
   */
  lotsOnly?: boolean;
  /** Fuso e cidade do evento (D28): sessões e janelas de venda na hora do lugar. */
  place?: PlaceTime;
  /** Quem paga a taxa de serviço das vendas do evento (D57). */
  serviceFeeMode?: ServiceFeeMode;
}

export function PartnerEventTicketingManager({
  eventListingId,
  asAdmin = false,
  accountNotice,
  financePanel,
  lotsOnly = false,
  place,
  serviceFeeMode = 'pass_to_buyer',
}: PartnerEventTicketingManagerProps) {
  const tz = place?.timeZone;
  const {
    occurrences,
    loading: occLoading,
    reload: reloadOccurrences,
  } = useEventOccurrences(eventListingId);
  const [selectedOccurrenceId, setSelectedOccurrenceId] = useState<string>('');
  const [chosenTab, setActiveTab] = useState<ManagerTab>('lots');
  const activeTab: ManagerTab = lotsOnly ? 'lots' : chosenTab;

  useEffect(() => {
    if (!selectedOccurrenceId && occurrences.length > 0 && occurrences[0]) {
      setSelectedOccurrenceId(occurrences[0].id);
    }
  }, [occurrences, selectedOccurrenceId]);

  const {
    ticketTypes,
    loading: lotsLoading,
    reload: reloadLots,
  } = useManagementTicketTypes(selectedOccurrenceId || undefined);

  const {
    analytics,
    orders,
    checkIns,
    refunds,
    loading: salesLoading,
    reload: reloadSales,
    performCheckIn,
  } = usePartnerEventSales(
    lotsOnly ? undefined : eventListingId,
    selectedOccurrenceId || undefined,
    asAdmin
  );

  const [feedback, setFeedback] = useState<ManagerFeedback | null>(null);

  const lotForm = useTicketLotForm({
    selectedOccurrenceId,
    timeZone: tz,
    reloadLots,
    setFeedback,
  });

  const { t, i18n } = useTranslation();
  const selectedOccurrence = occurrences.find((occ) => occ.id === selectedOccurrenceId);
  const paidOrders = orders.filter(
    (order) =>
      order.occurrenceId === selectedOccurrenceId &&
      (order.status === 'paid' || order.status === 'partially_refunded')
  ).length;

  return (
    <div className="space-y-4">
      {accountNotice}

      {occurrences.length > 0 && (
        <div className="-mx-4">
          <FilterPills
            label={t('ticketCheckout.sessionsLabel')}
            options={occurrences.map((occ) => ({
              value: occ.id,
              label: t('ticketLots.occurrenceChip', {
                date: formatBusinessDateTime(occ.startsAt, i18n.language, tz),
                count: occ.capacity,
              }),
            }))}
            value={selectedOccurrenceId}
            onChange={setSelectedOccurrenceId}
          />
        </div>
      )}

      {!lotsOnly && (
        <SessionActions
          eventListingId={eventListingId}
          occurrence={selectedOccurrence}
          paidOrders={paidOrders}
          place={place}
          onChanged={(message) => {
            setFeedback({ type: 'success', message });
            void reloadOccurrences();
            void reloadSales();
          }}
        />
      )}

      {!lotsOnly && (
        <ManagerTabBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          showFinance={financePanel !== undefined}
          counts={{
            lots: ticketTypes.length,
            attendees: orders.length,
            checkIns: checkIns.length,
            refunds: refunds.length,
          }}
        />
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-control border text-meta flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-success-soft border-success-line text-success'
              : 'bg-danger-soft border-danger-line text-danger'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {occLoading || lotsLoading || salesLoading ? (
        <ListLoading label={t('ticketLots.loading')} />
      ) : activeTab === 'lots' ? (
        <LotsTab
          form={lotForm}
          ticketTypes={ticketTypes}
          selectedOccurrenceId={selectedOccurrenceId}
          serviceFeeMode={serviceFeeMode}
          timeZone={tz}
        />
      ) : activeTab === 'sales' ? (
        <SalesTab analytics={analytics} />
      ) : activeTab === 'attendees' ? (
        <AttendeesTab orders={orders} timeZone={tz} />
      ) : activeTab === 'checkin' ? (
        <CheckInTab
          occurrenceId={selectedOccurrenceId}
          sessionLabel={
            selectedOccurrence
              ? formatBusinessDateTime(selectedOccurrence.startsAt, i18n.language, tz)
              : ''
          }
          checkIns={checkIns}
          performCheckIn={performCheckIn}
          reloadSales={reloadSales}
        />
      ) : activeTab === 'refunds' ? (
        <RefundsTab refunds={refunds} orders={orders} timeZone={tz} />
      ) : (
        financePanel
      )}
    </div>
  );
}
