import { Ticket as TicketIcon } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import {
  formatBusinessDate,
  formatBusinessDateTime,
} from '../../../../shared/utils/businessDateTime';
import { formatMoneyDeduction, formatMoneyMinor } from '../../../../shared/utils/money';
import { publicCodeWithPosition } from '../../../../shared/utils/publicCode';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ConfirmDialog, type ConfirmDialogData } from '../../../../ui/components/ConfirmDialog';
import {
  PurchaseReceiptSheet,
  type ReceiptLine,
} from '../../../../ui/components/purchases/PurchaseReceiptSheet';
import { ListCard } from '../../../../ui/components/ListRows';
import { afterSheetsClose } from '../../../../ui/components/sheet/useSheetHistory';
import { StatusText } from '../../../../ui/components/StatusText';
import { TextButton } from '../../../../ui/components/TextButton';
import { useOpenTicket } from '../../hooks/useOpenTicket';
import type { TicketPurchasesSource } from '../../hooks/useTicketPurchases';
import type { Ticket, TicketOrder } from '../../types/ticketing';
import { isOrderPayable } from '../../utils/ticketPurchaseSection';
import {
  canRequestRefund,
  canTransferTicket,
  previewOrderRefund,
} from '../../utils/ticketWalletRules';
import { TicketPaymentDialog } from '../checkout/TicketPaymentDialog';
import { TicketPassSheet } from '../wallet/TicketPassSheet';
import { TransferTicketSheet } from '../wallet/TransferTicketSheet';

/** Venda que o comprador pode reclamar; o formato é o de `ClaimableSale` do payment. */
export interface TicketOrderClaimSale {
  referenceType: 'ticket_order';
  referenceId: string;
  serviceStartsAt: string;
  serviceEndsAt: string;
}

/** O que o "Pedir ajuda" da compra recebe (D54): a compra e o que resolve o ingresso na hora. */
export interface TicketOrderHelp {
  subject: { type: 'ticket_order'; id: string; code: string; title: string; timeZone?: string };
  ticketActions: {
    /** Abre a transferência; `onDone` roda depois de transferir. */
    onTransfer: (ticketId: string, onDone: () => void) => void;
    onViewTicket: (ticketId: string) => void;
  };
}

const PAID = new Set<TicketOrder['status']>(['paid', 'partially_refunded', 'chargeback']);

function claimSaleOf(order: TicketOrder): TicketOrderClaimSale | null {
  if (!order.eventSnapshot) return null;
  if (order.status !== 'paid' && order.status !== 'partially_refunded') return null;
  return {
    referenceType: 'ticket_order',
    referenceId: order.id,
    serviceStartsAt: order.eventSnapshot.startsAt,
    serviceEndsAt: order.eventSnapshot.endsAt || order.eventSnapshot.startsAt,
  };
}

interface TicketPurchaseDetailsProps {
  source: TicketPurchasesSource;
  orderId: string | null;
  onClose: () => void;
  onViewTickets: () => void;
  onOpenEvent: (eventId: string) => void;
  /** Slot da composição para "Relatar problema" (D16, 2A). */
  renderClaimAction?: (sale: TicketOrderClaimSale) => ReactNode;
  /** Slot da composição para o reembolso que não chegou e a contestação no banco (D56). */
  renderMoneyStatus?: (sale: { referenceType: string; referenceId: string }) => ReactNode;
  /** Slot da composição para "Pedir ajuda" (D54). */
  renderHelpAction?: (help: TicketOrderHelp) => ReactNode;
}

/**
 * Folha de uma compra de ingressos: recibo, cada ingresso com o número dele e, conforme o momento, pagar,
 * cancelar ou relatar. O valor do reembolso só aparece na confirmação, depois de tocar em cancelar.
 */
export function TicketPurchaseDetails({
  source,
  orderId,
  onClose,
  onViewTickets,
  onOpenEvent,
  renderClaimAction,
  renderMoneyStatus,
  renderHelpAction,
}: TicketPurchaseDetailsProps) {
  const { t, i18n } = useTranslation();
  const [confirm, setConfirm] = useState<ConfirmDialogData | null>(null);
  const { actions, orders, tickets } = source;
  const openTicket = useOpenTicket(tickets);
  const afterTransfer = useRef<(() => void) | null>(null);
  const order = orders.find((candidate) => candidate.id === orderId) ?? null;
  const now = new Date();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const canTransfer = (ticket: Ticket) =>
    canTransferTicket(
      ticket,
      orders.find((candidate) => candidate.id === ticket.orderId),
      now
    );
  const withTicket = (ticketId: string, run: (ticket: Ticket) => void) => {
    const ticket = tickets.find((candidate) => candidate.id === ticketId);
    if (ticket) run(ticket);
  };

  const closePayment = () => {
    source.setPayingOrderId(null);
    void source.reload();
  };

  const leavePayment = (open: () => void) => {
    source.setPayingOrderId(null);
    afterSheetsClose(open);
  };

  const askCancel = (target: TicketOrder) => {
    // Só para mostrar antes de confirmar; o valor devolvido é decidido pelo backend.
    const refund = previewOrderRefund(target, now);
    if (!refund || refund.reason === 'none' || !refund.until) return;
    const date = formatBusinessDateTime(refund.until, i18n.language);
    const policyTitle = t(
      `salesPolicy.policies.event.${target.salesPolicySnapshot.cancellationPolicy}.title`
    );
    const message =
      refund.reason === 'policy'
        ? t(
            (target.serviceFeeMinor ?? 0) > 0
              ? 'purchases.confirm.policyKeepsFee'
              : 'purchases.confirm.policy',
            { policy: policyTitle, percent: refund.percent, date }
          )
        : t(
            `purchases.confirm.${refund.reason}${refund.serviceFeeRefundMinor > 0 ? 'WithFee' : ''}`,
            { date }
          );
    setConfirm({
      title: t('purchases.confirm.title'),
      highlight: {
        label: t('purchases.confirm.refundLabel'),
        value: money(refund.refundMinor + refund.serviceFeeRefundMinor),
      },
      message,
      note: t('purchases.confirm.note'),
      confirmLabel: t('purchases.confirm.confirm'),
      cancelLabel: t('purchases.confirm.keep'),
      onCancel: () => setConfirm(null),
      onConfirm: () => {
        setConfirm(null);
        onClose();
        void actions.requestRefund(target);
      },
    });
  };

  let sheet: ReactNode = null;
  if (order) {
    const event = order.eventSnapshot;
    const held = tickets
      .filter((ticket) => ticket.orderId === order.id && ticket.status !== 'transferred')
      .sort((a, b) => a.position - b.position);
    const away = held.length > 0 ? Math.max(0, order.ticketCount - held.length) : 0;
    const upcoming = event ? new Date(event.startsAt).getTime() > now.getTime() : false;
    const lines: ReceiptLine[] = [
      {
        label: t('purchases.receipt.tickets', { count: order.ticketCount }),
        value: money(order.subtotalMinor),
      },
    ];
    if (order.discountMinor > 0) {
      lines.push({
        label: t('purchases.receipt.discount'),
        value: formatMoneyDeduction(order.discountMinor, i18n.language),
      });
    }
    if ((order.serviceFeeMinor ?? 0) > 0) {
      lines.push({ label: t('purchases.receipt.serviceFee'), value: money(order.serviceFeeMinor) });
    }
    lines.push({
      label: t('purchases.receipt.total'),
      value: money(order.totalMinor),
      emphasis: 'total',
    });

    const policy = order.salesPolicySnapshot?.cancellationPolicy;
    const payable = isOrderPayable(order, now);
    let footer: ReactNode = null;
    // Em disputa, o cartão do alto já diz o que acontece: cancelar ou relatar não vale aqui.
    if (order.status === 'chargeback') {
      footer = null;
    } else if (PAID.has(order.status) && upcoming) {
      footer = canRequestRefund(order, tickets, now) ? (
        <div className="flex justify-center">
          <TextButton tone="danger" disabled={actions.busy} onClick={() => askCancel(order)}>
            {t('purchases.receipt.cancel')}
          </TextButton>
        </div>
      ) : (
        <p className="text-meta text-ink-muted text-center">
          {t('purchases.receipt.cancelEndedTickets')}
        </p>
      );
    } else if (!upcoming) {
      const sale = renderClaimAction ? claimSaleOf(order) : null;
      footer = sale ? renderClaimAction?.(sale) : null;
    }

    sheet = (
      <PurchaseReceiptSheet
        open
        onClose={onClose}
        title={event?.title ?? t('ticketWallet.title')}
        code={order.code}
        purchasedAt={order.createdAt}
        serviceLine={
          event
            ? [
                event.locationName,
                formatBusinessDate(
                  event.startsAt,
                  i18n.language,
                  {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  },
                  event.timeZone
                ) + placeTimeSuffix(t, event, event.startsAt),
              ]
                .filter(Boolean)
                .join(' · ')
            : ''
        }
        alert={renderMoneyStatus?.({ referenceType: 'ticket_order', referenceId: order.id })}
        lines={lines}
        policy={
          policy
            ? t('purchases.receipt.policy', {
                title: t(`salesPolicy.policies.event.${policy}.title`),
                description: t(`salesPolicy.policies.event.${policy}.description`),
              })
            : undefined
        }
        primaryAction={
          payable
            ? {
                label: t('purchases.pay'),
                onClick: () => {
                  onClose();
                  source.setPayingOrderId(order.id);
                },
              }
            : undefined
        }
        items={
          PAID.has(order.status) &&
          held.length > 0 && (
            <section className="space-y-2">
              <h4 className="px-1 text-meta font-semibold text-ink-muted">
                {t('purchases.receipt.ticketsTitle')}
              </h4>
              <ListCard label={t('purchases.receipt.ticketsTitle')}>
                {held.map((ticket) => (
                  <CardRow
                    key={ticket.id}
                    leading={<CardRowIcon icon={TicketIcon} />}
                    title={t('purchases.receipt.ticketRow', {
                      number: ticket.position,
                      name: ticket.holderName,
                    })}
                    sub={publicCodeWithPosition(ticket.purchaseCode, ticket.position)}
                    aside={
                      ticket.status === 'disputed' && (
                        <StatusText tone="warn">
                          {t('ticketWallet.ticketStatus.disputed')}
                        </StatusText>
                      )
                    }
                    onClick={() => openTicket.open(ticket)}
                  />
                ))}
              </ListCard>
              {away > 0 && (
                <p className="px-1 text-meta text-ink-muted">
                  {t('purchases.receipt.transferredTickets', { count: away })}
                </p>
              )}
            </section>
          )
        }
        footer={footer}
        help={renderHelpAction?.({
          subject: {
            type: 'ticket_order',
            id: order.id,
            code: order.code,
            title: event?.title ?? t('ticketWallet.title'),
            timeZone: event?.timeZone,
          },
          ticketActions: {
            onTransfer: (ticketId, onDone) =>
              withTicket(ticketId, (ticket) => {
                afterTransfer.current = onDone;
                actions.setTransferTicket(ticket);
              }),
            onViewTicket: (ticketId) => withTicket(ticketId, openTicket.open),
          },
        })}
      />
    );
  }

  return (
    <>
      <TicketPaymentDialog
        orderId={source.payingOrderId}
        onClose={closePayment}
        actions={{
          viewPurchase: () => leavePayment(onViewTickets),
          viewPurchases: closePayment,
          openListing: (eventId) => leavePayment(() => onOpenEvent(eventId)),
          chooseAgain: (eventId) => {
            const left = orders.find(({ id }) => id === source.payingOrderId);
            leavePayment(() => (left ? void source.chooseAgain(left) : onOpenEvent(eventId)));
          },
          secondary: { label: t('purchaseOutcome.close'), onAction: closePayment },
        }}
      />
      {sheet}
      <TicketPassSheet
        ticket={openTicket.ticket}
        actions={actions}
        canTransfer={openTicket.ticket !== null && canTransfer(openTicket.ticket)}
        onClose={openTicket.close}
      />
      <TransferTicketSheet
        actions={actions}
        onDone={() => {
          afterTransfer.current?.();
          afterTransfer.current = null;
        }}
      />
      <ConfirmDialog data={confirm} />
    </>
  );
}
