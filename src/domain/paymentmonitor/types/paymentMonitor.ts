/** Respostas de `/api/console/payment-checks` e `/api/console/stripe-watch` (D56), espelho do servidor. */

/** Conferência de um dia (Brasília) entre o Stripe e o app. */
export interface PaymentCheckDay {
  /** `AAAA-MM-DD`. */
  day: string;
  finishedAt: string;
  payments: number;
  /** Pagos no Stripe e confirmados no app só pela conferência. */
  corrected: number;
  casesOpened: number;
}

/** Achado que virou caso e espera a decisão de uma pessoa. */
export interface PaymentCheckCase {
  id: string;
  topic: 'refund_outside_app' | 'payment_unmatched';
  /** Número da compra. */
  code: string;
  amountMinor: number;
}

export interface PaymentChecks {
  /** `null`: a de hoje ainda não terminou. */
  today: PaymentCheckDay | null;
  days: PaymentCheckDay[];
  cases: PaymentCheckCase[];
}

export interface StripeWatch {
  /** Última rodada da vigia; `null`: nunca rodou. */
  checkedAt: string | null;
  lastReceivedAt: string | null;
  failuresLastHour: number;
  waitingPurchases: number;
  /** Nas últimas 24 h. */
  recoveredPurchases: number;
  alert: {
    /** `silent`: o Stripe não entrega; `failing`: o app recebe e não consegue tratar. */
    problem: 'silent' | 'failing';
    since: string;
    caseId: string | null;
  } | null;
}
