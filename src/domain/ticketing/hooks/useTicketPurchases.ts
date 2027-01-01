import { Ticket as TicketIcon } from 'lucide-react';
import { createElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeChecks } from '../../../shared/hooks/useResumeChecks';
import { formatBusinessDay, formatSessionLabel } from '../../../shared/utils/businessDateTime';
import { holdUntil } from '../../../shared/utils/holdUntil';
import { keepChoice } from '../../../shared/utils/keptChoice';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import { type ResumeCheck, resumableIds } from '../../../shared/utils/resumePurchase';
import type { PurchaseEntry, PurchaseResume } from '../../../ui/components/purchases/purchaseEntry';
import type { StatusTone } from '../../../ui/components/StatusText';
import { checkTicketOrderResumeUseCase } from '../application/usecases/checkTicketOrderResumeUseCase';
import type { TicketOrder } from '../types/ticketing';
import { type KeptTickets, ticketChoiceScope } from '../utils/keptTickets';
import { isOrderPayable, ticketPurchaseSection } from '../utils/ticketPurchaseSection';
import { useTicketWalletActions } from './useTicketWalletActions';
import { useUserTicketsAndOrders } from './useUserTickets';

const STATUS: Record<TicketOrder['status'], { tone: StatusTone; key: string }> = {
  paid: { tone: 'success', key: 'paid' },
  partially_refunded: { tone: 'muted', key: 'partiallyRefunded' },
  chargeback: { tone: 'warn', key: 'disputed' },
  pending_payment: { tone: 'warn', key: 'awaitingPayment' },
  payment_failed: { tone: 'warn', key: 'awaitingPayment' },
  payment_processing: { tone: 'info', key: 'processing' },
  refunded: { tone: 'muted', key: 'refunded' },
  canceled: { tone: 'muted', key: 'refunded' },
  expired: { tone: 'muted', key: 'notCompleted' },
};

/**
 * Pedidos de ingresso como linhas do histórico de Compras, com as ações da carteira; `onOpenEvent` abre o
 * evento de um pedido.
 */
export function useTicketPurchases(onOpenEvent: (eventId: string) => void) {
  const { t, i18n } = useTranslation();
  const wallet = useUserTicketsAndOrders(true);
  const actions = useTicketWalletActions(wallet);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const now = new Date();
  const left = resumableIds(
    wallet.orders.map((order) => ({
      id: order.id,
      listingId: order.eventListingId,
      createdAt: order.createdAt,
      serviceStartsAt: order.eventSnapshot?.startsAt,
      expired: order.status === 'expired',
      expiresAt: order.expiresAt,
    })),
    now
  );
  const checks = useResumeChecks(
    wallet.orders.filter(({ id }) => left.has(id)),
    checkTicketOrderResumeUseCase
  );

  /** Abre o evento com a mesma escolha; `check` vem de quem já conferiu os lotes. */
  const continueOrder = (order: TicketOrder, check: ResumeCheck<KeptTickets> | null) => {
    if (check?.state === 'open' && check.choice) {
      keepChoice(ticketChoiceScope(order.eventListingId), check.choice);
    }
    onOpenEvent(order.eventListingId);
  };

  const resumeOf = (order: TicketOrder): PurchaseResume => {
    const check = checks[order.id];
    const event = order.eventSnapshot;
    return {
      copy: 'tickets',
      when: [
        event &&
          formatSessionLabel(event.startsAt, i18n.language, event.timeZone) +
            placeTimeSuffix(t, event, event.startsAt),
        t('checkout.units.ticket', { count: order.ticketCount }),
      ]
        .filter(Boolean)
        .join(' · '),
      state: check?.state ?? 'checking',
      onContinue: () => continueOrder(order, check ?? null),
    };
  };

  const entryOf = (order: TicketOrder): PurchaseEntry => {
    const resumable = left.has(order.id);
    const section = resumable ? 'pending' : ticketPurchaseSection(order, now);
    const payable = isOrderPayable(order, now);
    const status =
      section === 'canceled' &&
      (order.status === 'pending_payment' || order.status === 'payment_failed')
        ? STATUS.expired
        : STATUS[order.status];
    const event = order.eventSnapshot;
    return {
      key: `ticket:${order.id}`,
      section,
      icon: createElement(TicketIcon, { size: 20, 'aria-hidden': true }),
      title: event?.title ?? t('ticketWallet.title'),
      code: order.code,
      purchasedAt: order.createdAt,
      serviceLine: event
        ? t('purchases.service.event', {
            date: formatBusinessDay(event.startsAt, i18n.language, event.timeZone),
          })
        : '',
      amountMinor: order.totalMinor,
      struck: section === 'canceled',
      status: {
        tone: resumable ? 'warn' : status.tone,
        text:
          status.key === 'awaitingPayment' && !order.expiresAt
            ? t('purchases.status.awaitingPaymentNoTime')
            : t(`purchases.status.${status.key}`, {
                time: holdUntil(
                  t,
                  { expiresAt: order.expiresAt, timeZone: event?.timeZone, city: event?.city },
                  i18n.language
                ),
              }),
      },
      quickAction: payable
        ? {
            label: t('purchases.pay'),
            onClick: () => setPayingOrderId(order.id),
          }
        : undefined,
      resume: resumable ? resumeOf(order) : undefined,
    };
  };

  return {
    ...wallet,
    actions,
    payingOrderId,
    setPayingOrderId,
    /** O tempo acabou na página de pagar: confere os lotes e reabre o evento com a mesma escolha. */
    chooseAgain: async (order: TicketOrder) =>
      continueOrder(order, await checkTicketOrderResumeUseCase(order).catch(() => null)),
    entries: wallet.orders.map(entryOf),
  };
}

export type TicketPurchasesSource = ReturnType<typeof useTicketPurchases>;
