import { closeRefundRecoveryApplicationUseCase } from '../refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from '../refunds/completeRefundApplicationUseCase';
import { recoverClaimRefundApplicationUseCase } from '../refunds/recoverClaimRefundApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from '../refunds/refundAttempt';

/** Webhook do reembolso decidido numa reclamação. */
export async function reconcileClaimRefundApplicationUseCase(
  claimId: string,
  refund: Record<string, unknown>
): Promise<void> {
  const source = { kind: 'claim', id: claimId } as const;
  const outcome = refundOutcomeOf(refund);
  if (outcome === 'failed') {
    await recoverClaimRefundApplicationUseCase(claimId, refundAttemptOf(refund));
  } else if (outcome === 'succeeded') {
    const reference = String(refund.id || '');
    await completeRefundApplicationUseCase(source, { reference, amountMinor: 0 });
    await closeRefundRecoveryApplicationUseCase(source, reference);
  }
}
