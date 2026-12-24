import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDay, formatSessionLabel } from '../../../shared/utils/businessDateTime';
import { formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import type { KeyValueItem } from '../../../ui/components/KeyValueList';
import type { StatusTone } from '../../../ui/components/StatusText';
import type { PurchaseRecord, PurchaseRow, RecordTicket } from '../types/casework';
import { type CaseStatus, deskPersonName, serviceDateTime } from './caseText';

const PURCHASE_TONE: Record<string, StatusTone> = {
  paid: 'success',
  confirmed: 'success',
  completed: 'success',
  pending_payment: 'warn',
  payment_processing: 'warn',
  chargeback: 'danger',
  disputed: 'danger',
};

export function purchaseStatus({ status }: PurchaseRow, t: Translate): CaseStatus {
  return {
    tone: PURCHASE_TONE[status] ?? 'muted',
    text: t(`casework.purchaseStatus.${status}`, { defaultValue: status }),
  };
}

/** "UG-7K4M-9XWR · 3 ingressos". */
export function purchaseLine({ code, type, units }: PurchaseRow, t: Translate): string {
  return [code, t(`casework.units.${type}`, { count: units })].join(t('common.listSeparator'));
}

/** "Sáb., 20 de dez. · 20:00 · Jericoacoara", na hora do lugar. */
export function recordServiceLine(record: PurchaseRecord, t: Translate, locale: string): string {
  const { startsAt, timeZone, city } = record;
  const zone = { timeZone: timeZone ?? undefined, city: city ?? undefined };
  const when = startsAt
    ? `${formatSessionLabel(startsAt, locale, zone.timeZone)}${placeTimeSuffix(t, zone, startsAt)}`
    : null;
  return [when, city].filter(Boolean).join(t('common.listSeparator'));
}

type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded'
  | 'partial'
  | 'canceled'
  | 'disputed';

const PAYMENT_STATUS: Record<string, PaymentStatus> = {
  pending_payment: 'pending',
  payment_processing: 'processing',
  payment_failed: 'failed',
  expired: 'expired',
  partially_refunded: 'partial',
  refunded: 'refunded',
  canceled: 'canceled',
  chargeback: 'disputed',
  disputed: 'disputed',
};

const PAYMENT_TONE: Partial<Record<PaymentStatus, KeyValueItem['tone']>> = {
  paid: 'success',
  pending: 'warn',
  processing: 'warn',
  disputed: 'danger',
};

/** Pago, devolvido e repassado, um por linha (D54, tela 7). */
export function recordMoney(record: PurchaseRecord, t: Translate, locale: string): KeyValueItem[] {
  const { payment, refunds, payout } = record;
  const line = (amountMinor: number, status: string) =>
    t('casework.record.amountStatus', { amount: formatMoneyMinor(amountMinor, locale), status });
  const paid = PAYMENT_STATUS[record.status] ?? 'paid';
  const items: KeyValueItem[] = [
    {
      key: 'payment',
      label: t(`casework.methods.${payment.method ?? 'none'}`, {
        defaultValue: t('casework.methods.other'),
      }),
      value: line(payment.totalMinor, t(`casework.payStatus.${paid}`)),
      tone: PAYMENT_TONE[paid],
    },
    ...refunds.map(
      (refund, index): KeyValueItem => ({
        key: `refund-${index}`,
        label: t('casework.record.refund'),
        value: line(
          refund.amountMinor,
          t(`casework.refundStatus.${refund.status}`, { defaultValue: refund.status })
        ),
        tone:
          refund.status === 'approved'
            ? 'success'
            : refund.status === 'failed' || refund.status === 'rejected'
              ? 'danger'
              : 'warn',
      })
    ),
  ];
  if (payout) {
    const status = t(`casework.payoutStatus.${payout.status}`, {
      date: formatBusinessDay(payout.expectedAt, locale),
      defaultValue: payout.status,
    });
    const holds = payout.holdReasons.map((reason) =>
      t(`casework.holdReasons.${reason}`, { defaultValue: reason })
    );
    items.push({
      key: 'payout',
      label: t(`casework.record.${record.type === 'ticket_order' ? 'payout' : 'payoutPartner'}`),
      value: line(payout.amountMinor, [status, ...holds].join(t('common.listSeparator'))),
      tone:
        payout.status === 'released'
          ? 'success'
          : payout.status === 'canceled'
            ? undefined
            : 'warn',
    });
  }
  return items;
}

/** Até quando dá para transferir; nada quando a compra não tem ingresso. */
export function recordTransferNote(
  record: PurchaseRecord,
  t: Translate,
  locale: string,
  now: Date = new Date()
): string | undefined {
  const { transfer } = record;
  if (!transfer) return undefined;
  if (!transfer.allowed) return t('casework.record.transferNo');
  if (!transfer.until) return undefined;
  if (Date.parse(transfer.until) <= now.getTime()) return t('casework.record.transferClosed');
  return t('casework.record.transferUntil', {
    when: serviceDateTime(transfer.until, record, t, locale),
  });
}

/** "com @bia.souza desde 6 de dez." e o que mais importa daquele ingresso. */
export function recordTicketLine(
  ticket: RecordTicket,
  record: PurchaseRecord,
  t: Translate,
  locale: string,
  now: Date = new Date()
): string {
  const person = deskPersonName(ticket.owner, t);
  const forSomeoneElse =
    ticket.holderName !== null && ticket.holderName !== record.buyer?.shortName;
  const holder = ticket.transferred
    ? t('casework.record.withSince', { person, date: formatBusinessDay(ticket.since, locale) })
    : t(`casework.record.${forSomeoneElse ? 'withNever' : 'with'}`, { person });
  const linkOpen = ticket.linkExpiresAt && Date.parse(ticket.linkExpiresAt) > now.getTime();
  return [
    holder,
    linkOpen &&
      t('casework.record.linkUntil', {
        when: formatConsoleWhen(ticket.linkExpiresAt ?? '', t, locale, now),
      }),
    ticket.status !== 'issued' &&
      t(`casework.ticketStatus.${ticket.status}`, { defaultValue: ticket.status }),
  ]
    .filter(Boolean)
    .join(t('common.listSeparator'));
}
