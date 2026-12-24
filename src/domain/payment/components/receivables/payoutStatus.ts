import type { PayoutEntryView, PayoutHoldReason } from '../../types/receivables';

export type PayoutStatusKey =
  | 'pending'
  | 'claim'
  | 'dispute'
  | 'refund'
  | 'service_proof'
  | 'released'
  | 'fully_refunded'
  | 'dispute_lost';

const TONE: Record<PayoutStatusKey, string> = {
  pending: 'bg-info-soft text-info border-info-line',
  claim: 'bg-warn-soft text-warn border-warn-line',
  dispute: 'bg-warn-soft text-warn border-warn-line',
  refund: 'bg-warn-soft text-warn border-warn-line',
  service_proof: 'bg-warn-soft text-warn border-warn-line',
  released: 'bg-success-soft text-success border-success-line',
  fully_refunded: 'bg-surface text-ink/70 border-line',
  dispute_lost: 'bg-danger-soft text-danger border-danger-line',
};

/** Mais de uma retenção: aparece a que mais depende de decisão. */
const HOLD_ORDER: readonly PayoutHoldReason[] = ['claim', 'dispute', 'refund', 'service_proof'];

export function payoutStatusKey(entry: PayoutEntryView): PayoutStatusKey {
  if (entry.status === 'released') return 'released';
  if (entry.status === 'canceled') {
    return entry.canceledReason === 'dispute_lost' ? 'dispute_lost' : 'fully_refunded';
  }
  if (entry.status === 'on_hold') {
    return HOLD_ORDER.find((reason) => entry.holdReasons.includes(reason)) ?? 'service_proof';
  }
  return 'pending';
}

export function payoutStatusTone(key: PayoutStatusKey): string {
  return TONE[key];
}
