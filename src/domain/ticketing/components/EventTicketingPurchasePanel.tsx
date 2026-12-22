import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { PlaceTime } from '../../../shared/utils/placeTime';
import { GlassCard } from '../../../ui/components/GlassCard';
import { ListLoading } from '../../../ui/components/ListState';
import { TermsAcceptanceField } from '../../../ui/legal/TermsAcceptanceField';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';
import { useEventOccurrences } from '../../events';
import { useEventSalesPolicy } from '../hooks/useEventSalesPolicy';
import { useTicketCheckout } from '../hooks/useTicketCheckout';
import { usePublicTicketTypes } from '../hooks/useTicketTypes';
import { IssuedTicketsCard } from './checkout/IssuedTicketsCard';
import { OccurrencePicker } from './checkout/OccurrencePicker';
import { SalesPolicyNotice } from './checkout/SalesPolicyNotice';
import { TicketBuyerForm } from './checkout/TicketBuyerForm';
import { TicketOrderPaymentStep } from './checkout/TicketOrderPaymentStep';
import { TicketPaymentOutcome } from './checkout/TicketPaymentOutcome';
import { TicketTypeList } from './checkout/TicketTypeList';

interface EventTicketingPurchasePanelProps {
  eventId?: string;
  occurrenceId?: string;
  eventTitle: string;
  userEmail?: string;
  userName?: string;
  onRequireLogin?: () => void;
  maxTicketsPerUser?: number;
  onViewTickets: () => void;
  onViewPurchases: () => void;
  /** Fuso e cidade do evento: as datas aparecem na hora do lugar (D28). */
  place?: PlaceTime;
}

export function EventTicketingPurchasePanel({
  eventId,
  occurrenceId: initialOccurrenceId,
  eventTitle,
  userEmail,
  userName,
  onRequireLogin,
  maxTicketsPerUser = 5,
  onViewTickets,
  onViewPurchases,
  place,
}: EventTicketingPurchasePanelProps) {
  const { t, i18n } = useTranslation();
  const { occurrences, loading: occurrencesLoading } = useEventOccurrences(
    !initialOccurrenceId && eventId ? eventId : undefined
  );
  const [selectedOccurrenceId, setSelectedOccurrenceId] = useState(initialOccurrenceId || '');

  useEffect(() => {
    if (initialOccurrenceId) setSelectedOccurrenceId(initialOccurrenceId);
    else if (!selectedOccurrenceId && occurrences[0]) setSelectedOccurrenceId(occurrences[0].id);
  }, [initialOccurrenceId, occurrences, selectedOccurrenceId]);

  const occurrenceId = initialOccurrenceId || selectedOccurrenceId;
  const {
    ticketTypes,
    loading,
    error: loadError,
    reload,
  } = usePublicTicketTypes(occurrenceId || undefined);
  const salesPolicy = useEventSalesPolicy(eventId);
  const checkout = useTicketCheckout({
    occurrenceId,
    ticketTypes,
    maxTicketsPerUser,
    initialBuyer: { name: userName, email: userEmail },
    reloadTicketTypes: reload,
    onRequireLogin,
  });
  const { order } = checkout;

  if ((loading || occurrencesLoading) && ticketTypes.length === 0) {
    return <ListLoading label={t('ticketCheckout.loading')} />;
  }

  if (loadError) {
    return (
      <p
        role="alert"
        className="p-4 rounded-control bg-danger-soft border border-danger-line text-danger text-meta flex items-center gap-2"
      >
        <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
        {t('ticketCheckout.loadError')}
      </p>
    );
  }

  if (ticketTypes.length === 0 && occurrences.length <= 1) return null;

  if (order?.status === 'paid') {
    return (
      <IssuedTicketsCard
        order={order}
        eventTitle={eventTitle}
        tickets={checkout.issuedTickets}
        onBuyMore={checkout.reset}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-title font-semibold text-ink">{t('ticketCheckout.title')}</h2>
        <span className="text-meta text-ink-muted">
          {t('ticketCheckout.limit', { count: checkout.effectiveMaxPerUser })}
        </span>
      </div>

      {!initialOccurrenceId && occurrences.length > 1 && !order && (
        <OccurrencePicker
          occurrences={occurrences}
          selectedId={selectedOccurrenceId}
          place={place}
          onSelect={(id) => {
            setSelectedOccurrenceId(id);
            checkout.clearQuantities();
          }}
        />
      )}

      {order ? (
        <TicketPaymentOutcome
          orderId={order.id}
          startPaying
          actions={{
            viewPurchase: onViewTickets,
            viewPurchases: onViewPurchases,
            openListing: checkout.reset,
            chooseAgain: checkout.reset,
          }}
          renderPaying={(frame) => (
            <TicketOrderPaymentStep order={order} serverNow={checkout.serverNow} {...frame} />
          )}
        />
      ) : (
        <>
          <TicketTypeList
            ticketTypes={ticketTypes}
            quantities={checkout.quantities}
            totalQuantity={checkout.totalQuantity}
            maxPerUser={checkout.effectiveMaxPerUser}
            onChange={checkout.changeQuantity}
          />

          {checkout.totalQuantity > 0 && (
            <GlassCard className="p-4 space-y-3">
              <TicketBuyerForm checkout={checkout} />
              {salesPolicy && !checkout.isAllFree && <SalesPolicyNotice policy={salesPolicy} />}
              <TermsAcceptanceField
                audience="buyer"
                checked={checkout.termsAccepted}
                onChange={checkout.setTermsAccepted}
              />
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                <div>
                  <span className="text-meta text-ink-muted block">
                    {t('ticketCheckout.ticketCount', { count: checkout.totalQuantity })}
                  </span>
                  <span className="text-title font-bold text-ink tabular-nums">
                    {checkout.isAllFree
                      ? t('ticketCheckout.free')
                      : formatMoneyMinor(checkout.estimatedSubtotalMinor, i18n.language)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={checkout.submitting || !checkout.termsAccepted}
                  onClick={() => void checkout.reserve()}
                  className={`${BUTTON_PRIMARY} min-h-12 px-5 inline-flex items-center gap-2`}
                >
                  {checkout.submitting && (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  )}
                  {checkout.isAllFree
                    ? t('ticketCheckout.registerFree')
                    : t('ticketCheckout.reserve')}
                </button>
              </div>
            </GlassCard>
          )}
        </>
      )}

      {checkout.error && (
        <p
          role="alert"
          className="p-3 rounded-control bg-danger-soft border border-danger-line text-danger text-meta flex items-center gap-2"
        >
          <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          {checkout.error}
        </p>
      )}
    </div>
  );
}
