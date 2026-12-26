import { E164_PATTERN } from '../../../shared/kernel/phone';
import type { ProviderRefund } from '../ports/paymentGatewayPort';
import type {
  MyRefundRecoveryView,
  PixKeyKind,
  RefundFailureCause,
  RefundRecovery,
  RefundRecoveryStatus,
  RefundSource,
} from '../types/refundRecovery';

const DAY_MS = 24 * 60 * 60 * 1000;
/** A chave Pix some 30 dias depois do pagamento (AGENTS.md §7.6). */
export const PIX_KEY_RETENTION_DAYS = 30;

/** Código da transação Pix (EndToEndId): E, 8 do banco, 12 da data e hora, 11 livres. */
export const PIX_TRANSACTION_CODE = /^E[A-Z0-9]{8}\d{12}[A-Za-z0-9]{11}$/;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 77;
const RANDOM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const FINISHED: ReadonlySet<RefundRecoveryStatus> = new Set([
  'paid',
  'refunded',
  'settled_by_dispute',
]);

export function isFinished(recovery: RefundRecovery): boolean {
  return FINISHED.has(recovery.status);
}

export function refundRecoveryId(source: RefundSource): string {
  return `rr_${source.kind}_${source.id}`;
}

/** Motivos em https://docs.stripe.com/refunds#failed-refunds; sem motivo, quem recusou foi o banco. */
export function causeOfFailedRefund(
  status: string,
  failureReason: string | null
): RefundFailureCause {
  if (status === 'canceled' || failureReason === 'merchant_request') return 'provider';
  if (failureReason === 'insufficient_funds') return 'balance';
  if (failureReason === 'charge_for_pending_refund_disputed') return 'dispute';
  return 'bank';
}

/** Chave no formato do Pix, ou `null`. CPF e CNPJ não são aceitos: o Use Guide não os guarda (D56). */
export function normalizePixKey(kind: PixKeyKind, raw: string): string | null {
  const value = raw.trim();
  if (kind === 'email') {
    const email = value.toLowerCase();
    return email.length <= EMAIL_MAX && EMAIL.test(email) ? email : null;
  }
  if (kind === 'phone') return E164_PATTERN.test(value) ? value : null;
  const random = value.toLowerCase();
  return RANDOM.test(random) ? random : null;
}

/** O bastante para a pessoa reconhecer a própria chave. */
export function maskPixKey(kind: PixKeyKind, value: string): string {
  if (kind === 'email') {
    const [user = '', domain = ''] = value.split('@');
    return `${user.slice(0, 1)}***@${domain}`;
  }
  return `***${value.slice(-4)}`;
}

/** Para onde vai um reembolso que falhou: só a recusa do banco pede outra conta ao comprador. */
export function statusAfterFailure(
  cause: RefundFailureCause,
  hasKey: boolean
): RefundRecoveryStatus {
  if (cause !== 'bank') return 'retry';
  return hasKey ? 'key_received' : 'awaiting_key';
}

export function eraseKeyAt(paidAt: Date): string {
  return new Date(paidAt.getTime() + PIX_KEY_RETENTION_DAYS * DAY_MS).toISOString();
}

export function withoutKey(
  recovery: RefundRecovery
): Pick<RefundRecovery, 'pixKey' | 'eraseKeyAt'> {
  return { pixKey: recovery.pixKey && { ...recovery.pixKey, value: null }, eraseKeyAt: null };
}

const ACTIVE_REFUND: ReadonlySet<string> = new Set(['succeeded', 'pending', 'requires_action']);

/** Reembolso do mesmo pedido que o Stripe já aceitou: repetir devolveria duas vezes. */
export function findSentRefund(
  recovery: RefundRecovery,
  refunds: ProviderRefund[]
): ProviderRefund | undefined {
  const wanted = Object.entries(recovery.metadata);
  return refunds.find(
    (refund) =>
      ACTIVE_REFUND.has(refund.status) &&
      wanted.every(([key, value]) => refund.metadata[key] === value)
  );
}

/** O que já voltou ao comprador neste pagamento, pelo Stripe ou por Pix, fora este reembolso. */
export function alreadyReturnedMinor(
  recovery: RefundRecovery,
  payment: { refunds: ProviderRefund[]; recoveries: RefundRecovery[] }
): number {
  const byProvider = payment.refunds
    .filter((refund) => ACTIVE_REFUND.has(refund.status))
    .reduce((sum, refund) => sum + refund.amountMinor, 0);
  const byPix = payment.recoveries
    .filter((other) => other.id !== recovery.id && other.status === 'paid')
    .reduce((sum, other) => sum + other.amountMinor, 0);
  return byProvider + byPix;
}

function recipientStatus(status: RefundRecoveryStatus): MyRefundRecoveryView['status'] {
  switch (status) {
    case 'awaiting_key':
      return 'needs_key';
    case 'paid':
      return 'paid_by_pix';
    case 'refunded':
    case 'settled_by_dispute':
      return status;
    default:
      return 'in_progress';
  }
}

export function toMyRecoveryView(recovery: RefundRecovery): MyRefundRecoveryView {
  const { pixKey, payment } = recovery;
  return {
    id: recovery.id,
    sourceKind: recovery.source.kind,
    referenceType: recovery.referenceType,
    referenceId: recovery.referenceId,
    title: recovery.title,
    code: recovery.code ?? null,
    amountMinor: recovery.amountMinor,
    status: recipientStatus(recovery.status),
    refusedByBank: recovery.cause === 'bank',
    requestedAt: recovery.requestedAt,
    refusedAt: recovery.failedAt,
    keyRefusedAt: recovery.keyRefusedAt,
    pixKey: pixKey && {
      kind: pixKey.kind,
      masked: pixKey.masked,
      receivedAt: pixKey.receivedAt,
    },
    payment: payment && { paidAt: payment.paidAt, transactionCode: payment.transactionCode },
    finishedAt: recovery.finishedAt,
  };
}
