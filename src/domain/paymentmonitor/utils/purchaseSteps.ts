import type { PurchaseFunnel, PurchaseStepCounts } from '../types/paymentMonitor';

/** As etapas na ordem em que acontecem. */
export const PURCHASE_STEPS = ['chosen', 'reserved', 'paymentOpened', 'paid'] as const;
export type PurchaseStepId = (typeof PURCHASE_STEPS)[number];

export interface PurchaseStepRow {
  step: PurchaseStepId;
  count: number;
  /** Quantas chegaram à etapa anterior e não a esta; `null` na primeira. */
  drop: { count: number; from: number; percent: number } | null;
}

/** Percentual inteiro; só dá 0 quando não houve nenhuma e só dá 100 quando foram todas. */
export function wholePercent(part: number, whole: number): number {
  if (whole <= 0 || part <= 0) return 0;
  if (part >= whole) return 100;
  return Math.min(99, Math.max(1, Math.round((part / whole) * 100)));
}

export function allPurchases({ tickets, bookings }: PurchaseFunnel): PurchaseStepCounts {
  return {
    chosen: tickets.chosen + bookings.chosen,
    reserved: tickets.reserved + bookings.reserved,
    paymentOpened: tickets.paymentOpened + bookings.paymentOpened,
    paid: tickets.paid + bookings.paid,
  };
}

/**
 * Uma etapa pode ter mais compras do que a anterior: quem escolheu antes do período e pagou dentro dele, ou
 * quem comprou duas vezes seguidas (a escolha repetida em 30 minutos conta uma vez). Nesse caso, ninguém parou.
 */
export function purchaseStepRows(counts: PurchaseStepCounts): PurchaseStepRow[] {
  return PURCHASE_STEPS.map((step, index) => {
    const previous = PURCHASE_STEPS[index - 1];
    const count = counts[step];
    if (!previous) return { step, count, drop: null };
    const from = counts[previous];
    const stopped = Math.max(0, from - count);
    return { step, count, drop: { count: stopped, from, percent: wholePercent(stopped, from) } };
  });
}

/** Onde mais gente para; `null` quando ninguém parou. */
export function biggestDrop(rows: readonly PurchaseStepRow[]): {
  step: Exclude<PurchaseStepId, 'chosen'>;
  count: number;
  from: number;
  percent: number;
} | null {
  let biggest: ReturnType<typeof biggestDrop> = null;
  for (const { step, drop } of rows) {
    if (step === 'chosen' || !drop || drop.count === 0) continue;
    if (!biggest || drop.count > biggest.count) biggest = { step, ...drop };
  }
  return biggest;
}
