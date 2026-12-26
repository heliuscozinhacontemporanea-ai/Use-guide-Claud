import type { Translate } from '../../../../shared/i18n/translate';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import type { StatusTone } from '../../../../ui/components/StatusText';
import type { SaleRef } from '../../types/paymentDispute';
import type { PayoutEntryView, PayoutHoldReason } from '../../types/receivables';
import type { MyRefundRecovery } from '../../types/refundRecovery';
import { disputedSaleOf } from '../../utils/disputeView';

export type PayoutStatusKey =
  | 'expected'
  | 'pending'
  | 'claim'
  | 'dispute'
  | 'refund'
  | 'service_proof'
  | 'pix_key'
  | 'pix_on_way'
  | 'paid_by_pix'
  | 'released'
  | 'fully_refunded'
  | 'dispute_lost';

export type PixShareStatus = MyRefundRecovery['status'];

const TONE: Record<PayoutStatusKey, StatusTone> = {
  expected: 'muted',
  pending: 'info',
  claim: 'warn',
  dispute: 'warn',
  refund: 'warn',
  service_proof: 'warn',
  pix_key: 'warn',
  pix_on_way: 'info',
  paid_by_pix: 'success',
  released: 'success',
  fully_refunded: 'muted',
  dispute_lost: 'danger',
};

/** Mais de uma retenção: aparece a que mais depende de decisão. */
const HOLD_ORDER: readonly PayoutHoldReason[] = ['claim', 'dispute', 'refund', 'service_proof'];

/** Transferida, mas ainda presa no Stripe, a venda continua com a previsão (D56). */
export function payoutStatusKey(
  entry: PayoutEntryView,
  pix?: PixShareStatus,
  now: Date = new Date()
): PayoutStatusKey {
  if (entry.pixPayment) return 'paid_by_pix';
  if (entry.status === 'released' && entry.arrived) return 'released';
  if (entry.status === 'canceled') {
    return entry.canceledReason === 'dispute_lost' ? 'dispute_lost' : 'fully_refunded';
  }
  if (entry.status === 'on_hold') {
    const hold = HOLD_ORDER.find((reason) => entry.holdReasons.includes(reason)) ?? 'service_proof';
    if (hold !== 'refund' || !pix) return hold;
    return pix === 'needs_key' ? 'pix_key' : 'pix_on_way';
  }
  return entry.expectedAt > now.toISOString() ? 'expected' : 'pending';
}

/** A venda que tem tela própria: contestada no banco (D56) ou à espera do Pix (D57). */
export function noticeSaleOf(entry: PayoutEntryView, pix?: PixShareStatus): SaleRef | null {
  const disputed = disputedSaleOf(entry);
  const status = payoutStatusKey(entry, pix);
  if (disputed || (status !== 'pix_key' && status !== 'pix_on_way')) return disputed;
  return {
    referenceType: entry.referenceType === 'booking' ? 'booking' : 'ticket_order',
    referenceId: entry.referenceId,
  };
}

/** O dinheiro já ficou com o parceiro. */
export function isPayoutReceived(status: PayoutStatusKey): boolean {
  return status === 'released' || status === 'paid_by_pix';
}

/** Não há mais valor a receber nesta venda. */
export function isPayoutClosed(status: PayoutStatusKey): boolean {
  return status === 'fully_refunded' || status === 'dispute_lost';
}

/** Situação curta, para a linha do extrato: "Previsão: 23 de jan.", "Contestada". */
export function payoutStatusLine(
  entry: PayoutEntryView,
  t: Translate,
  locale: string,
  pix?: PixShareStatus
): { tone: StatusTone; text: string } {
  const status = payoutStatusKey(entry, pix);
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
