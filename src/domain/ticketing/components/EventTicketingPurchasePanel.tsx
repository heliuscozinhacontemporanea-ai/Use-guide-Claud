import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LoginChoice } from '../../../shared/stores/useUIStore';
import { formatSessionLabel } from '../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { PlaceTime } from '../../../shared/utils/placeTime';
import { Dialog } from '../../../ui/components/Dialog';
import { ListError, ListLoading } from '../../../ui/components/ListState';
import { CheckoutBar } from '../../../ui/components/purchases/CheckoutBar';
import { afterSheetsClose } from '../../../ui/components/sheet/useSheetHistory';
import { useEventOccurrences } from '../../events';
import { useEventSalesPolicy } from '../hooks/useEventSalesPolicy';
import { useTicketCheckout } from '../hooks/useTicketCheckout';
import { usePublicTicketTypes } from '../hooks/useTicketTypes';
import { IssuedTicketsCard } from './checkout/IssuedTicketsCard';
import { OccurrencePicker } from './checkout/OccurrencePicker';
import { TicketDetailsStep } from './checkout/TicketDetailsStep';
import { TicketPaymentDialog } from './checkout/TicketPaymentDialog';
import { TicketTypeList } from './checkout/TicketTypeList';

interface EventTicketingPurchasePanelProps {
  eventId?: string;
  occurrenceId?: string;
  eventTitle: string;
  userName?: string;
  onRequireLogin?: (choice: LoginChoice) => void;
  maxTicketsPerUser?: number;
  onViewTickets: () => void;
  onViewPurchases: () => void;
  /** Fuso e cidade do evento: as datas aparecem na hora do lugar (D28). */
  place?: PlaceTime;
}

/**
 * Ingressos na página do evento (D56): escolher os lotes aqui e, por cima, "Seus dados" e "Pagar". A
 * barra com o total acompanha a rolagem enquanto a lista está na tela.
 */
export function EventTicketingPurchasePanel({
  eventId,
  occurrenceId: initialOccurrenceId,
  eventTitle,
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
    initialBuyerName: userName,
    reloadTicketTypes: reload,
    loginScope: `ticket-${eventId ?? occurrenceId}`,
    onRequireLogin:
      onRequireLogin &&
      ((countLabel) => {
        const startsAt = occurrences.find(({ id }) => id === occurrenceId)?.startsAt;
        onRequireLogin({
          kind: 'ticket',
          title: eventTitle,
          details: [
            startsAt && formatSessionLabel(startsAt, i18n.language, place?.timeZone),
            countLabel,
          ]
            .filter(Boolean)
            .join(' · '),
        });
      }),
  });
  const { order, step } = checkout;
  // Pago, vencido ou encerrado: sair da página de pagar recomeça a compra, sem voltar aos dados.
  const finished = useRef(false);
  const restart = () => {
    finished.current = false;
    checkout.reset();
  };
  const leaveTo = (open: () => void) => {
    restart();
    afterSheetsClose(open);
  };

  if ((loading || occurrencesLoading) && ticketTypes.length === 0) {
    return <ListLoading label={t('ticketCheckout.loading')} />;
  }

  if (loadError) {
    return <ListError message={t('ticketCheckout.loadError')} onRetry={() => void reload()} />;
  }

  if (ticketTypes.length === 0 && occurrences.length <= 1) return null;

  if (order?.status === 'paid') {
    return (
      <IssuedTicketsCard
        order={order}
        eventTitle={eventTitle}
        tickets={checkout.issuedTickets}
        onBuyMore={restart}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-title font-semibold text-ink">{t('ticketCheckout.title')}</h2>
        <span className="text-meta text-ink-muted">
          {t('ticketCheckout.limit', { count: checkout.maxPerUser })}
        </span>
      </div>

      {!initialOccurrenceId && occurrences.length > 1 && (
        <OccurrencePicker
          occurrences={occurrences}
          selectedId={selectedOccurrenceId}
          place={place}
          onSelect={(id) => {
            setSelectedOccurrenceId(id);
            checkout.clear();
          }}
        />
      )}

      <TicketTypeList ticketTypes={ticketTypes} selection={checkout} />

      {checkout.totalQuantity > 0 && (
        <div
          data-sticky-bar
          className="sticky bottom-[var(--page-bar-bottom,1rem)] z-10 rounded-card border border-line bg-surface-solid p-3.5 shadow-lg"
        >
          <CheckoutBar
            label={t('checkout.units.ticket', { count: checkout.totalQuantity })}
            total={
              checkout.isAllFree
                ? t('ticketCheckout.free')
                : formatMoneyMinor(checkout.totalMinor, i18n.language)
            }
            action={t('checkout.continue')}
            onAction={() => checkout.goTo('details')}
          />
        </div>
      )}

      <Dialog
        pages
        size="full"
        open={step !== 'choose' && checkout.totalQuantity > 0}
        onOpenChange={(open) => {
          if (!open) checkout.goTo('choose');
        }}
        title={t('checkout.detailsTitle')}
      >
        <TicketDetailsStep checkout={checkout} policy={salesPolicy} />
        <TicketPaymentDialog
          orderId={step === 'pay' ? (order?.id ?? null) : null}
          onClose={() => {
            if (finished.current) restart();
            else checkout.goTo('details');
          }}
          onFinal={() => {
            finished.current = true;
          }}
          actions={{
            viewPurchase: () => leaveTo(onViewTickets),
            viewPurchases: () => leaveTo(onViewPurchases),
            openListing: restart,
            chooseAgain: restart,
          }}
        />
      </Dialog>
    </div>
  );
}
