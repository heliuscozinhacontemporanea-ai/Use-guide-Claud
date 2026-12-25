import type { EncryptedField } from '../../../shared/kernel/fieldEncryption';

/** De onde veio o reembolso: o mesmo pedido nunca abre duas recuperações. */
export const REFUND_SOURCE_KINDS = ['ticket', 'booking', 'late_payment', 'claim'] as const;
export type RefundSourceKind = (typeof REFUND_SOURCE_KINDS)[number];

export interface RefundSource {
  kind: RefundSourceKind;
  /** Reembolso do pedido, reserva, pagamento fora do prazo ou reclamação. */
  id: string;
}

/**
 * Por que o reembolso não saiu. `bank`: o banco devolveu o dinheiro ao saldo e só outra conta resolve;
 * `balance`: faltou saldo na plataforma; `dispute`: o banco já analisa a compra; `provider`: o Stripe não
 * aceitou o pedido ou não respondeu.
 */
export type RefundFailureCause = 'bank' | 'balance' | 'dispute' | 'provider';

export type RefundRecoveryStatus =
  /** A equipe tenta de novo; nada a pedir ao comprador. */
  | 'retry'
  /** Reembolso novo enviado ao Stripe, sem resposta final. */
  | 'retrying'
  | 'awaiting_key'
  | 'key_received'
  | 'approval_pending'
  | 'approved'
  | 'paid'
  | 'refunded'
  /** O banco devolveu pela contestação: não há mais o que pagar. */
  | 'settled_by_dispute';

export const PIX_KEY_KINDS = ['email', 'phone', 'random'] as const;
export type PixKeyKind = (typeof PIX_KEY_KINDS)[number];

export interface RefundPixKey {
  kind: PixKeyKind;
  /** Classe Restrita na prática: cifrada, e `null` depois de apagada (AGENTS.md §7.6). */
  value: EncryptedField | null;
  masked: string;
  receivedAt: string;
}

export interface RefundPixApproval {
  requestedBy: string;
  requestedAt: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface RefundPixPayment {
  paidBy: string;
  paidAt: string;
  /** Código da transação no comprovante do banco (EndToEndId). */
  transactionCode: string;
}

/**
 * `refundRecoveries/{id}`: reembolso que não chegou ao comprador (D56). Coleção só de backend; a chave Pix é
 * o único dado confidencial, cifrada e apagada 30 dias depois do pagamento. O resto é Interno.
 */
export interface RefundRecovery {
  id: string;
  source: RefundSource;
  /** Venda ('ticket_order', 'booking'); o payment não interpreta o valor. */
  referenceType: string;
  referenceId: string;
  paymentIntentId: string;
  buyerUid: string | null;
  /** Nome do evento ou da oferta, para o aviso e a tela (classe pública). */
  title: string;
  amountMinor: number;
  serviceFeeMinor: number;
  /** Metadata do reembolso original: o novo leva a mesma, e o webhook termina o mesmo pedido. */
  metadata: Record<string, string>;
  status: RefundRecoveryStatus;
  cause: RefundFailureCause;
  /** Motivo do Stripe, como veio (ex.: `expired_or_canceled_card`). */
  failureReason: string | null;
  /** O valor voltou ao saldo da plataforma, com lançamento do Stripe. */
  returnedToBalance: boolean;
  /** Reembolsos do Stripe que já falharam: aviso repetido não reabre nada. */
  failedRefundIds: string[];
  requestedAt: string;
  failedAt: string;
  /** Novas tentativas pelo Stripe; entra na chave de idempotência. */
  attempts: number;
  /** Reembolso novo em andamento ou concluído. */
  providerRefundId: string | null;
  caseId: string | null;
  pixKey: RefundPixKey | null;
  /** A chave anterior não serviu (conta em nome de outra pessoa): o comprador vê por que precisa de outra. */
  keyRefusedAt: string | null;
  approval: RefundPixApproval | null;
  payment: RefundPixPayment | null;
  /** Quando a chave é apagada (30 dias depois do pagamento). */
  eraseKeyAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** O que o comprador vê: sem IDs do Stripe, sem quem é a equipe (AGENTS.md §7.9 regra 4). */
export interface BuyerRefundRecoveryView {
  id: string;
  sourceKind: RefundSourceKind;
  referenceType: string;
  referenceId: string;
  title: string;
  amountMinor: number;
  /** `needs_key`: falta a chave; `in_progress`: com a equipe ou com o banco. */
  status: 'needs_key' | 'in_progress' | 'paid_by_pix' | 'refunded' | 'settled_by_dispute';
  /** O banco recusou; falso quando a demora é nossa. */
  refusedByBank: boolean;
  requestedAt: string;
  refusedAt: string;
  /** Quando a equipe pediu outra chave. */
  keyRefusedAt: string | null;
  pixKey: { kind: PixKeyKind; masked: string; receivedAt: string } | null;
  payment: { paidAt: string; transactionCode: string } | null;
  finishedAt: string | null;
}

export interface RefundRecoveryChecks {
  /** O que já voltou ao comprador neste pagamento, pelo Stripe ou por Pix. */
  alreadyReturnedMinor: number;
  returnedToBalance: boolean;
  noOtherRefund: boolean;
  notDisputed: boolean;
}
