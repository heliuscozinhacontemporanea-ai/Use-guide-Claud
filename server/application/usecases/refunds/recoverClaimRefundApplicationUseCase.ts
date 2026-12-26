import { getPayoutEntryForReferenceUseCase, getSaleClaimUseCase } from '../../../domain/payment';
import { loadSupportPurchase } from '../support/supportPurchase';
import { openRefundRecovery } from './openRefundRecovery';
import type { RefundAttempt } from './refundAttempt';

/** Reembolso decidido numa reclamação que o banco recusou: a decisão continua valendo. */
export async function recoverClaimRefundApplicationUseCase(
  claimId: string,
  attempt: RefundAttempt
): Promise<void> {
  const claim = await getSaleClaimUseCase(claimId);
  if (!claim) return;
  const { referenceType, referenceId } = claim;
  const [purchase, entry] = await Promise.all([
    loadSupportPurchase({
      type: referenceType === 'booking' ? 'booking' : 'ticket_order',
      id: referenceId,
    }),
    getPayoutEntryForReferenceUseCase(referenceType, referenceId),
  ]);
  await openRefundRecovery(purchase, {
    ...attempt,
    source: { kind: 'claim', id: claim.id },
    referenceType,
    referenceId,
    paymentIntentId: entry?.paymentIntentId ?? '',
    recipientUid: claim.buyerUid,
    amountMinor: claim.refundAmountMinor ?? 0,
    buyerFeesMinor: claim.refundBuyerFeesMinor ?? 0,
    metadata: { referenceType: 'claim_refund', claimId: claim.id },
  });
}
