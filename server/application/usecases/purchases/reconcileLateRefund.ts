import { settlePaymentCheckCaseUseCase } from '../../../domain/casework';
import { closeRefundRecoveryApplicationUseCase } from '../refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from '../refunds/completeRefundApplicationUseCase';
import { recoverLatePaymentApplicationUseCase } from '../refunds/recoverLatePaymentApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from '../refunds/refundAttempt';
import type { SupportPurchaseRef } from '../support/supportPurchase';

/** Webhook da devolução de um pagamento que a compra não aceitou: não mexe na compra nem no repasse. */
export async function reconcileLateRefund(
  purchase: SupportPurchaseRef,
  refund: Record<string, unknown>
): Promise<void> {
  const paymentIntentId = String(refund.payment_intent || '');
  if (!paymentIntentId) return;
  const source = { kind: 'late_payment', id: paymentIntentId } as const;
  const outcome = refundOutcomeOf(refund);
  if (outcome === 'failed') {
    await recoverLatePaymentApplicationUseCase(purchase, paymentIntentId, refundAttemptOf(refund));
  } else if (outcome === 'succeeded') {
    const reference = String(refund.id || '');
    await completeRefundApplicationUseCase(source, { reference, amountMinor: 0 });
    await closeRefundRecoveryApplicationUseCase(source, reference);
    // A conferência do dia pode ter visto o pagamento antes do aviso do Stripe (D56).
    await settlePaymentCheckCaseUseCase(
      'payment_unmatched',
      purchase,
      paymentIntentId,
      'payment_returned'
    );
  }
}
