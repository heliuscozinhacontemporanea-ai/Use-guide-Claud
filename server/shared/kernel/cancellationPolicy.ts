/**
 * Políticas de cancelamento definidas pela plataforma (D14). O proprietário escolhe uma; a compra grava
 * a escolhida e o reembolso é calculado só no backend, em centavos (AGENTS.md §8.7).
 */
export const EVENT_CANCELLATION_POLICIES = ['flexible', 'moderate', 'strict', 'none'] as const;
export const BOOKING_CANCELLATION_POLICIES = ['flexible', 'moderate', 'strict', 'none'] as const;
export const TRANSFER_CANCELLATION_POLICIES = ['transfer_flexible', 'transfer_standard'] as const;

export type EventCancellationPolicy = (typeof EVENT_CANCELLATION_POLICIES)[number];
export type BookingCancellationPolicy =
  (typeof BOOKING_CANCELLATION_POLICIES)[number] | (typeof TRANSFER_CANCELLATION_POLICIES)[number];
export type CancellationPolicyId = EventCancellationPolicy | BookingCancellationPolicy;

/** Eventos, reservas (passeio, aluguel, entrada) e translados têm listas próprias. */
export type CancellationPolicyFamily = 'event' | 'booking' | 'transfer';

interface RefundTier {
  /** A partir de quantas horas antes do início vale o percentual. */
  hoursBefore: number;
  percent: number;
}

// Da mais flexível para a mais rígida: a ordem define o que é "mais flexível" ao trocar de política.
const POLICY_TIERS: Record<CancellationPolicyFamily, Record<string, RefundTier[]>> = {
  event: {
    flexible: [{ hoursBefore: 24, percent: 100 }],
    moderate: [{ hoursBefore: 7 * 24, percent: 100 }],
    strict: [{ hoursBefore: 30 * 24, percent: 100 }],
    none: [],
  },
  booking: {
    flexible: [{ hoursBefore: 24, percent: 100 }],
    moderate: [
      { hoursBefore: 5 * 24, percent: 100 },
      { hoursBefore: 24, percent: 50 },
    ],
    strict: [{ hoursBefore: 7 * 24, percent: 50 }],
    none: [],
  },
  // Código Civil art. 740: o transportador retém no máximo 5% quando o passageiro avisa a tempo.
  transfer: {
    transfer_flexible: [{ hoursBefore: 24, percent: 100 }],
    transfer_standard: [{ hoursBefore: 24, percent: 95 }],
  },
};

/** Direito de arrependimento (CDC art. 49): 7 dias da compra, até 48 h antes do início (D14). */
export const WITHDRAWAL_DAYS = 7;

/** Depois do aviso de reagendamento, o comprador tem 7 dias para pedir reembolso integral (D16, 4A). */
export const RESCHEDULE_REFUND_DAYS = 7;
export const WITHDRAWAL_MIN_HOURS_BEFORE_START = 48;

const HOUR_MS = 60 * 60 * 1000;

export function policiesOf(family: CancellationPolicyFamily): string[] {
  return Object.keys(POLICY_TIERS[family]);
}

/** As faixas da política, da mais cedo para a mais perto do início. */
export function refundTiersOf(
  family: CancellationPolicyFamily,
  policy: string
): readonly Readonly<RefundTier>[] {
  return POLICY_TIERS[family][policy] ?? [];
}

export function isCancellationPolicyAllowed(
  family: CancellationPolicyFamily,
  policy: string
): policy is CancellationPolicyId {
  return Object.hasOwn(POLICY_TIERS[family], policy);
}

/**
 * Até quantas horas antes do início o cancelamento devolve tudo, pela política (o "cancelamento grátis
 * até X h antes" do cartão de vitrine, D37). `null` quando a política não devolve tudo em nenhum prazo.
 */
export function freeCancellationHoursOf(
  family: CancellationPolicyFamily,
  policy: string
): number | null {
  const full = POLICY_TIERS[family][policy]?.find((tier) => tier.percent === 100);
  return full ? full.hoursBefore : null;
}

/** Depois de publicar, a política só muda para uma igual ou mais flexível (D14). */
export function canChangeCancellationPolicy(
  family: CancellationPolicyFamily,
  from: string,
  to: string
): boolean {
  const order = policiesOf(family);
  const fromIndex = order.indexOf(from);
  const toIndex = order.indexOf(to);
  return toIndex !== -1 && (fromIndex === -1 || toIndex <= fromIndex);
}

export interface CancellationTerms {
  /** Até quando volta o valor inteiro do serviço: a data mais tardia entre a política e o arrependimento (D56). */
  fullUntil: string | null;
  /**
   * Até quando voltam também as taxas de serviço e de transação: só no arrependimento (CDC art. 49) ou, no
   * translado, em todo o prazo da política (CC art. 740).
   */
  withFeesUntil: string | null;
  /** O que a política ainda devolve depois de `fullUntil`. */
  partial: { percent: number; until: string } | null;
}

/** Os prazos de cancelamento de uma compra em datas, para mostrar antes de pagar (AGENTS.md §8.7). */
export function cancellationTermsOf(params: {
  family: CancellationPolicyFamily;
  policy: string;
  purchasedAt: string;
  startsAt: string;
}): CancellationTerms {
  const purchasedAtMs = new Date(params.purchasedAt).getTime();
  const startsAtMs = new Date(params.startsAt).getTime();
  const afterPurchase = (ms: number) => (ms > purchasedAtMs ? ms : null);
  const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());
  const withdrawalMs = afterPurchase(
    Math.min(
      purchasedAtMs + WITHDRAWAL_DAYS * 24 * HOUR_MS,
      startsAtMs - WITHDRAWAL_MIN_HOURS_BEFORE_START * HOUR_MS
    )
  );
  const tiers = refundTiersOf(params.family, params.policy).map((tier) => ({
    percent: tier.percent,
    untilMs: afterPurchase(startsAtMs - tier.hoursBefore * HOUR_MS),
  }));
  const policyFullMs = tiers.find((tier) => tier.percent === 100)?.untilMs ?? null;
  const fullMs =
    withdrawalMs === null || policyFullMs === null
      ? (withdrawalMs ?? policyFullMs)
      : Math.max(withdrawalMs, policyFullMs);
  const partial = tiers.find(
    (tier) => tier.percent < 100 && tier.untilMs !== null && tier.untilMs > (fullMs ?? 0)
  );
  const withFeesMs = params.family === 'transfer' ? (partial?.untilMs ?? fullMs) : withdrawalMs;
  return {
    fullUntil: iso(fullMs),
    withFeesUntil: iso(withFeesMs),
    partial:
      partial?.untilMs != null
        ? { percent: partial.percent, until: new Date(partial.untilMs).toISOString() }
        : null,
  };
}

export interface BuyerRefund {
  reason: 'withdrawal' | 'reschedule' | 'policy' | 'none';
  percent: number;
  /** Parte do preço que volta. */
  refundMinor: number;
  /** Parte das taxas de serviço e de transação que volta. */
  feesRefundMinor: number;
  /** Até quando vale este reembolso (ISO); depois o valor muda ou acaba. `null` quando não há reembolso. */
  until: string | null;
}

/**
 * Quanto volta ao comprador que cancela. `paidMinor` é o preço pago; `feesMinor`, as taxas de serviço e de
 * transação, que só voltam no arrependimento e no reagendamento, ou no translado, com a mesma parte do
 * preço. Depois do início (ou no-show) não há reembolso.
 * `rescheduledAt` é o aviso da nova data: até 7 dias depois dele, volta tudo, sem multa ao proprietário.
 */
export function calculateBuyerRefund(params: {
  family: CancellationPolicyFamily;
  policy: CancellationPolicyId;
  purchasedAt: string;
  startsAt: string;
  now: Date;
  paidMinor: number;
  feesMinor: number;
  rescheduledAt?: string;
}): BuyerRefund {
  const nowMs = params.now.getTime();
  const startsAtMs = new Date(params.startsAt).getTime();
  const hoursUntilStart = (startsAtMs - nowMs) / HOUR_MS;
  const iso = (ms: number) => new Date(ms).toISOString();
  if (hoursUntilStart <= 0) {
    return { reason: 'none', percent: 0, refundMinor: 0, feesRefundMinor: 0, until: null };
  }
  const daysSinceReschedule = params.rescheduledAt
    ? (nowMs - new Date(params.rescheduledAt).getTime()) / (24 * HOUR_MS)
    : Number.POSITIVE_INFINITY;
  if (daysSinceReschedule >= 0 && daysSinceReschedule <= RESCHEDULE_REFUND_DAYS) {
    const rescheduledAtMs = new Date(params.rescheduledAt as string).getTime();
    return {
      reason: 'reschedule',
      percent: 100,
      refundMinor: params.paidMinor,
      feesRefundMinor: params.feesMinor,
      until: iso(Math.min(rescheduledAtMs + RESCHEDULE_REFUND_DAYS * 24 * HOUR_MS, startsAtMs)),
    };
  }
  const purchasedAtMs = new Date(params.purchasedAt).getTime();
  const daysSincePurchase = (nowMs - purchasedAtMs) / (24 * HOUR_MS);
  if (
    daysSincePurchase <= WITHDRAWAL_DAYS &&
    hoursUntilStart >= WITHDRAWAL_MIN_HOURS_BEFORE_START
  ) {
    return {
      reason: 'withdrawal',
      percent: 100,
      refundMinor: params.paidMinor,
      feesRefundMinor: params.feesMinor,
      until: iso(
        Math.min(
          purchasedAtMs + WITHDRAWAL_DAYS * 24 * HOUR_MS,
          startsAtMs - WITHDRAWAL_MIN_HOURS_BEFORE_START * HOUR_MS
        )
      ),
    };
  }
  const tiers = POLICY_TIERS[params.family][params.policy] ?? [];
  const tier = tiers.find((candidate) => hoursUntilStart >= candidate.hoursBefore);
  const percent = tier?.percent ?? 0;
  const isTransfer = params.family === 'transfer';
  return {
    reason: percent > 0 ? 'policy' : 'none',
    percent,
    // Arredonda para baixo: nunca devolve mais do que o percentual da política. No translado, para cima e
    // sobre as taxas também: a lei manda devolver pelo menos 95% do que foi pago (CC art. 740).
    refundMinor: isTransfer
      ? Math.ceil((params.paidMinor * percent) / 100)
      : Math.floor((params.paidMinor * percent) / 100),
    feesRefundMinor: isTransfer ? Math.ceil((params.feesMinor * percent) / 100) : 0,
    until: tier && percent > 0 ? iso(startsAtMs - tier.hoursBefore * HOUR_MS) : null,
  };
}
