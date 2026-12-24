import type { Translate } from '../../../../shared/i18n/translate';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import type { StatusTone } from '../../../../ui/components/StatusText';
import type { PayoutEntryView, PayoutHoldReason } from '../../types/receivables';

export type PayoutStatusKey =
  | 'expected'
  | 'pending'
  | 'claim'
  | 'dispute'
  | 'refund'
  | 'service_proof'
  | 'released'
  | 'fully_refunded'
  | 'dispute_lost';

const TONE: Record<PayoutStatusKey, StatusTone> = {
  expected: 'muted',
  pending: 'info',
  claim: 'warn',
  dispute: 'warn',
  refund: 'warn',
  service_proof: 'warn',
  released: 'success',
  fully_refunded: 'muted',
  dispute_lost: 'danger',
};

/** Mais de uma retenção: aparece a que mais depende de decisão. */
const HOLD_ORDER: readonly PayoutHoldReason[] = ['claim', 'dispute', 'refund', 'service_proof'];

/** Transferida, mas ainda presa no Stripe, a venda continua com a previsão (D56). */
export function payoutStatusKey(entry: PayoutEntryView, now: Date = new Date()): PayoutStatusKey {
  if (entry.status === 'released' && entry.arrived) return 'released';
  if (entry.status === 'canceled') {
    return entry.canceledReason === 'dispute_lost' ? 'dispute_lost' : 'fully_refunded';
  }
  if (entry.status === 'on_hold') {
    return HOLD_ORDER.find((reason) => entry.holdReasons.includes(reason)) ?? 'service_proof';
  }
  return entry.expectedAt > now.toISOString() ? 'expected' : 'pending';
}

/** Não há mais valor a receber nesta venda. */
export function isPayoutClosed(status: PayoutStatusKey): boolean {
  return status === 'fully_refunded' || status === 'dispute_lost';
}

/** Situação curta, para a linha do extrato: "Previsão: 23 de jan.", "Contestada". */
export function payoutStatusLine(
  entry: PayoutEntryView,
  t: Translate,
  locale: string
): { tone: StatusTone; text: string } {
  const status = payoutStatusKey(entry);
  return {
    tone: TONE[status],
    text: t(`receivables.statement.short.${status}`, {
      date: formatBusinessDay(entry.expectedAt, locale),
    }),
  };
}

/** Valor da venda que fica com o parceiro. */
export function payoutNetMinor(entry: PayoutEntryView): number {
  return Math.max(0, entry.partnerAmountMinor - entry.offsetMinor);
}

export function payoutTitle(entry: PayoutEntryView, t: Translate): string {
  const kind = entry.referenceType === 'booking' ? 'fallbackBooking' : 'fallbackTicket';
  return entry.title ?? t(`receivables.statement.${kind}`);
}

/** "2 ingressos no cartão · evento em 3 de jan.", com o dia na hora do lugar. */
export function payoutSaleLine(entry: PayoutEntryView, t: Translate, locale: string): string {
  const kind = entry.referenceType === 'booking' ? 'booking' : 'ticket';
  return t(`receivables.statement.sale.${kind}.${entry.method ?? 'any'}`, {
    count: entry.units,
    date: formatBusinessDay(entry.serviceStartsAt, locale, entry.timeZone ?? undefined),
  });
}
