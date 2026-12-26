import type { PaymentVariant } from '../../../shared/kernel/platformFees';
import type { VerifiedWebhookEvent } from '../ports/paymentGatewayPort';

/** `silent`: o Stripe não chega ao app. `failing`: chega, e o app não consegue tratar. */
export type StripeWatchProblem = 'silent' | 'failing';

export interface StripeWatchAlert {
  problem: StripeWatchProblem;
  /** Criação do primeiro aviso que ficou sem tratar. */
  since: string;
  /** Caso da Operação técnica, aberto junto do alerta. */
  caseId: string | null;
}

/** Aviso que a busca encontrou e o app ainda não conseguiu tratar. */
export interface UnsettledStripeEvent {
  id: string;
  type: string;
  createdAt: string;
  /** O Stripe chegou a entregar, e a falha foi do app. */
  received: boolean;
}

/** `paymentMonitor/stripeEvents`: até onde a busca já viu e o que ficou para trás (D56). Classe Interna. */
export interface StripeWatchState {
  /** Avisos criados até aqui já foram vistos. */
  coveredUntil: string;
  checkedAt: string;
  unsettled: UnsettledStripeEvent[];
  /** Primeiro aviso não entregue desde a última entrega do Stripe; vira alerta se durar. */
  silentSince: string | null;
  alert: StripeWatchAlert | null;
}

/** O que a busca encontrou sem tratar, do mais antigo para o mais novo. */
export interface MissedStripeEvents {
  coveredUntil: string;
  events: { event: VerifiedWebhookEvent; received: boolean }[];
}

/** O painel "Avisos do Stripe" do console. */
export interface StripeWatchSummary {
  checkedAt: string | null;
  lastReceivedAt: string | null;
  /** Avisos que falharam ou não chegaram na última hora. */
  failuresLastHour: number;
  /** Compras pagas que o app ainda não confirmou. */
  waitingPurchases: number;
  /** Compras confirmadas pela busca nas últimas 24 h. */
  recoveredPurchases: number;
  alert: StripeWatchAlert | null;
}

/** Quanto o Stripe ficou de um pagamento. */
export interface ProviderFee {
  variant: PaymentVariant;
  amountMinor: number;
  chargedMinor: number;
}

/** Pagamento aprovado no Stripe, com a venda a que pertence. */
export interface ProviderPayment {
  paymentIntentId: string;
  paidAt: string;
  metadata: Record<string, string>;
  /** O valor inteiro já voltou para quem pagou. */
  returned: boolean;
  /** `null`: o Stripe ainda não fechou a conta deste pagamento, ou a forma de pagar não é do app. */
  fee: ProviderFee | null;
}

/** Devolução no Stripe, com a cobrança inteira ao lado. */
export interface ProviderRefundActivity {
  refundId: string;
  createdAt: string;
  paymentIntentId: string;
  status: string;
  /** Da devolução: vazia quando ela não saiu do app. */
  metadata: Record<string, string>;
  /** Da cobrança: diz qual foi a venda. */
  paymentMetadata: Record<string, string>;
  amountMinor: number;
  paidMinor: number;
  /** Tudo o que já voltou desta cobrança. */
  refundedMinor: number;
}

/** `paymentChecks/{AAAA-MM-DD}`: conferência do dia entre o Stripe e o app (D56). Classe Interna. */
export interface PaymentCheckDay {
  /** Dia em Brasília. */
  day: string;
  finishedAt: string;
  /** Movimentos do Stripe criados até aqui já foram conferidos. */
  coveredUntil: string;
  payments: number;
  /** Pago no Stripe, e o app só confirmou nesta conferência. */
  corrected: number;
  casesOpened: number;
}
