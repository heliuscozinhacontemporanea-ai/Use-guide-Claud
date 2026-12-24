import { causeOfFailedRefund, type RefundFailure } from '../../../domain/payment';

/** O que o Stripe disse de um reembolso que não saiu. */
export type RefundAttempt = Pick<
  RefundFailure,
  'cause' | 'failureReason' | 'returnedToBalance' | 'providerRefundId' | 'requestedAt'
>;

/** O pedido nem chegou a virar reembolso: o dinheiro continua no saldo. */
export const REFUND_NOT_CREATED: RefundAttempt = {
  cause: 'provider',
  failureReason: null,
  returnedToBalance: true,
  providerRefundId: null,
  requestedAt: null,
};

/** Objeto Refund do webhook (`refund.updated`, `refund.failed`). */
export function refundAttemptOf(refund: Record<string, unknown>): RefundAttempt {
  const failureReason = typeof refund.failure_reason === 'string' ? refund.failure_reason : null;
  return {
    cause: causeOfFailedRefund(String(refund.status || ''), failureReason),
    failureReason,
    returnedToBalance: Boolean(refund.failure_balance_transaction),
    providerRefundId: String(refund.id || '') || null,
    // A recusa pode chegar dias depois do pedido.
    requestedAt:
      typeof refund.created === 'number' ? new Date(refund.created * 1000).toISOString() : null,
  };
}

export type RefundEventOutcome = 'succeeded' | 'failed' | 'waiting';

/** `pending` e `requires_action` não são reembolso aprovado (AGENTS.md §8.6 item 6). */
export function refundOutcomeOf(refund: Record<string, unknown>): RefundEventOutcome {
  if (refund.status === 'succeeded') return 'succeeded';
  return refund.status === 'failed' || refund.status === 'canceled' ? 'failed' : 'waiting';
}
