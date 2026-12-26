/** Extrato e dívidas do parceiro (D14, D16), como a API devolve. */
export type PayoutEntryStatus = 'pending' | 'on_hold' | 'released' | 'canceled';
/**
 * `service_proof`: o passeio espera o check-in ou a confirmação do comprador (D20). `refund`: um reembolso
 * desta venda ainda não chegou ao comprador (D56).
 */
export type PayoutHoldReason = 'dispute' | 'claim' | 'service_proof' | 'refund';

export interface PayoutEntryView {
  id: string;
  referenceType: 'ticket_order' | 'booking' | string;
  referenceId: string;
  /** Número da compra (§9.6). */
  code: string;
  title: string | null;
  accountKey: string;
  grossMinor: number;
  /** Taxas pagas pelo comprador (serviço e transação): não saem do valor do parceiro. */
  buyerFeesMinor: number;
  refundedMinor: number;
  platformFeeMinor: number;
  partnerAmountMinor: number;
  offsetMinor: number;
  status: PayoutEntryStatus;
  holdReasons: PayoutHoldReason[];
  serviceStartsAt: string;
  serviceEndsAt: string;
  /** Fuso do estabelecimento, para o dia do serviço. */
  timeZone: string | null;
  units: number;
  method: 'card' | 'pix' | null;
  releaseAt: string;
  releasedAt: string | null;
  /** Paga por Pix, fora do Stripe, com o código do comprovante (D57). */
  pixPayment: { paidAt: string; transactionCode: string } | null;
  /** Dia em que o dinheiro fica com o parceiro, e se já chegou (D56). */
  expectedAt: string;
  arrived: boolean;
  canceledReason: 'fully_refunded' | 'dispute_lost' | null;
  createdAt: string;
}

export interface PayoutPage {
  data: PayoutEntryView[];
  nextCursor: string | null;
}

export type AccountDebtReason = 'cancellation_penalty' | 'dispute_lost' | 'post_release_refund';
export type AccountDebtStatus = 'open' | 'suspended' | 'paid' | 'waived';
export type ForceMajeureStatus = 'pending' | 'approved' | 'rejected';

export interface AccountDebtView {
  id: string;
  accountKey: string;
  reason: AccountDebtReason;
  referenceType: string;
  amountMinor: number;
  remainingMinor: number;
  status: AccountDebtStatus;
  dueAt: string;
  overdue: boolean;
  forceMajeureStatus?: ForceMajeureStatus;
  createdAt: string;
}
