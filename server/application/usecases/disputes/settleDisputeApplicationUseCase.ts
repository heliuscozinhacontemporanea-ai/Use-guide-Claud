import {
  finishDisputeCaseUseCase,
  finishRefundRecoveryCaseUseCase,
  type SupportCase,
} from '../../../domain/casework';
import {
  cancelPartnerShareByDisputeUseCase,
  closePayoutDisputeUseCase,
  type DisputeOutcome,
  getPayoutEntryForReferenceUseCase,
  type PaymentDispute,
  settleDisputeUseCase,
} from '../../../domain/payment';
import { notifyDisputeSettled } from './disputeNotices';
import type { RestoredPurchase } from './restorePurchaseAfterDispute';

const CASE_OUTCOME = {
  won: 'dispute_won',
  lost_platform_absorbs: 'dispute_platform_pays',
  lost_partner_pays: 'dispute_partner_pays',
} as const satisfies Record<DisputeOutcome, SupportCase['outcome']>;

/** Fim da contestação: o repasse anda ou é cancelado, o caso termina e as pessoas são avisadas. */
export async function settleDisputeApplicationUseCase(
  dispute: PaymentDispute,
  outcome: DisputeOutcome,
  details: {
    restored?: RestoredPurchase;
    /** Quem da equipe concluiu; ausente quando foi o sistema. */
    by?: { staffUid: string; reason: string; note: string };
  } = {}
): Promise<SupportCase | null> {
  // Lido antes: encerrar com o parceiro sem o valor zera o repasse.
  const entry = await getPayoutEntryForReferenceUseCase(dispute.referenceType, dispute.referenceId);
  await closePayoutDisputeUseCase(dispute.paymentIntentId, outcome);
  const partnerShare = await cancelPartnerShareByDisputeUseCase(dispute.paymentIntentId);
  if (partnerShare?.caseId) {
    await finishRefundRecoveryCaseUseCase(partnerShare.caseId, 'settled_by_dispute');
  }
  const settled = await settleDisputeUseCase(dispute.id, outcome);
  const supportCase = dispute.caseId
    ? await finishDisputeCaseUseCase(dispute.caseId, CASE_OUTCOME[outcome], details.by ?? null)
    : null;
  await notifyDisputeSettled(settled, {
    outcome,
    sellerAmountMinor:
      entry && entry.status !== 'canceled'
        ? entry.partnerAmountMinor
        : (settled.seller?.amountMinor ?? 0),
    ...(details.restored ? { restored: details.restored } : {}),
  });
  return supportCase;
}
