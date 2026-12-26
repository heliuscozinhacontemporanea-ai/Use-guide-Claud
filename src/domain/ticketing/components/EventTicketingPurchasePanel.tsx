import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentOutcome } from '../../../shared/hooks/usePaymentOutcome';
import type { LoginChoice } from '../../../shared/stores/useUIStore';
import { formatSessionLabel } from '../../../shared/utils/businessDateTime';
import { readKeptChoice } from '../../../shared/utils/keptChoice';
import { type PlaceTime, placeTimeSuffix } from '../../../shared/utils/placeTime';
import { Dialog } from '../../../ui/components/Dialog';
import { ListError, ListLoading } from '../../../ui/components/ListState';
import { CheckoutBar } from '../../../ui/components/purchases/CheckoutBar';
import type { RenderPurchasePayment } from '../../../ui/components/purchases/PurchaseOutcomeView';
import { afterSheetsClose } from '../../../ui/components/sheet/useSheetHistory';
import { useEventOccurrences } from '../../events';
import { useEventSalesPolicy } from '../hooks/useEventSalesPolicy';
import { useTicketCheckout } from '../hooks/useTicketCheckout';
import { usePublicTicketTypes } from '../hooks/useTicketTypes';
import { type KeptTickets, ticketChoiceScope } from '../utils/keptTickets';
import { ticketBarTotal } from '../utils/ticketBarTotal';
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
  /** Escolheu e tocou em Continuar: a contagem por etapa (D56). */
  onChosen?: () => void;
  /** Página de pagar, montada em src/app. */
  renderPayment: RenderPurchasePayment;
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
  onChosen,
  renderPayment,
  place,
}: EventTicketingPurchasePanelProps) {
  const { t, i18n } = useTranslation();
  const { occurrences, loading: occurrencesLoading } = useEventOccurrences(
    !initialOccurrenceId && eventId ? eventId : undefined
  );
  const choiceScope = ticketChoiceScope(eventId ?? initialOccurrenceId ?? '');
  // A escolha guardada é de uma data: ela volta escolhida, com os ingressos.
  const [selectedOccurrenceId, setSelectedOccurrenceId] = useState(
    () => initialOccurrenceId || readKeptChoice<KeptTickets>(choiceScope)?.occurrenceId || ''
  );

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
  const startsAt = occurrences.find(({ id }) => id === occurrenceId)?.startsAt;
  const checkout = useTicketCheckout({
    occurrenceId,
    startsAt,
    ticketTypes,
    maxTicketsPerUser,
    initialBuyerName: userName,
    reloadTicketTypes: reload,
    loginScope: choiceScope,
    onRequireLogin:
      onRequireLogin &&
      ((countLabel) =>
        onRequireLogin({
          kind: 'ticket',
          title: eventTitle,
          details: [
            startsAt && formatSessionLabel(startsAt, i18n.language, place?.timeZone),
            countLabel,
          ]
            .filter(Boolean)
            .join(' · '),
        })),
  });
  const { order, step } = checkout;
  // Pago ou encerrado: sair da página de pagar recomeça a compra. Vencido: volta aos dados, com a escolha.
  const finished = useRef<PaymentOutcome | null>(null);
  const restart = () => {
    finished.current = null;
    checkout.reset();
  };
  const chooseAgain = () => {
    finished.current = null;
    checkout.chooseAgain();
  };
  const closePayment = () => {
    if (finished.current === null) checkout.goTo('details');
    else if (finished.current === 'expired') chooseAgain();
    else restart();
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

      <TicketTypeList ticketTypes={ticketTypes} selection={checkout} startsAt={startsAt} />

      {checkout.totalQuantity > 0 && (
        <div
          data-sticky-bar
          className="sticky bottom-[var(--page-bar-bottom,1rem)] z-10 rounded-card border border-line bg-surface-solid p-3.5 shadow-lg"
        >
          <CheckoutBar
            {...ticketBarTotal(t, i18n.language, checkout)}
            action={t('checkout.continue')}
            onAction={() => {
              onChosen?.();
              checkout.goTo('details');
            }}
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
        <TicketDetailsStep
          checkout={checkout}
          policy={salesPolicy}
          event={{
            title: eventTitle,
            when:
              startsAt &&
              `${formatSessionLabel(startsAt, i18n.language, place?.timeZone)}${placeTimeSuffix(t, place, startsAt)}`,
          }}
        />
        <TicketPaymentDialog
          orderId={step === 'pay' ? (order?.id ?? null) : null}
          renderPayment={renderPayment}
          onClose={closePayment}
          onFinal={(outcome) => {
            finished.current = outcome;
          }}
          actions={{
            viewPurchase: () => leaveTo(onViewTickets),
            viewPurchases: () => leaveTo(onViewPurchases),
            openListing: restart,
            chooseAgain,
          }}
        />
      </Dialog>
    </div>
  );
}
