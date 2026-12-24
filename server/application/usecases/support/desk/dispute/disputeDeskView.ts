import { getPartnerRepliedAtUseCase, type SupportCase } from '../../../../../domain/casework';
import { getPurchaseEmailSentAtUseCase } from '../../../../../domain/notifications';
import { getDisputeUseCase, type PaymentDispute } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import type { SupportPurchase } from '../../supportPurchase';
import { disputeCoverLimitOf } from '../caseAccess';
import { purchaseTermsOf } from './purchaseTerms';

type Shown = Pick<
  PaymentDispute,
  | 'method'
  | 'amountMinor'
  | 'reason'
  | 'inquiry'
  | 'status'
  | 'openedAt'
  | 'responseDueAt'
  | 'partnerReplyDueAt'
  | 'usedAt'
  | 'defense'
  | 'accepted'
  | 'bankDecision'
  | 'outcome'
>;

/** Contestação, para quem está com o caso (D56): prova, prazo e quem fica sem o valor, sem IDs do Stripe. */
export interface DisputeDeskView extends Shown {
  /** Parte do parceiro nesta venda, e se já tinha sido repassada. */
  seller: PaymentDispute['seller'];
  /** Versão dos termos e quando foi aceita na compra. */
  terms: { version: string; acceptedAt: string } | null;
  /** Quando saiu o e-mail com os dados da compra. */
  purchaseEmailSentAt: string | null;
  partnerNotifiedAt: string;
  partnerRepliedAt: string | null;
  /** Até quanto quem abriu decide que o Use Guide cobre; `null` é sem teto, 0 é não decide. */
  coverLimitMinor: number | null;
}

export async function toDisputeDeskView(
  actor: StaffActor,
  supportCase: SupportCase,
  purchase: SupportPurchase | null
): Promise<DisputeDeskView | null> {
  if (supportCase.linked?.type !== 'dispute') return null;
  const dispute = await getDisputeUseCase(supportCase.linked.id);
  if (!dispute) return null;
  const limit = disputeCoverLimitOf(actor);
  return {
    method: dispute.method,
    amountMinor: dispute.amountMinor,
    reason: dispute.reason,
    inquiry: dispute.inquiry,
    status: dispute.status,
    openedAt: dispute.openedAt,
    responseDueAt: dispute.responseDueAt,
    partnerReplyDueAt: dispute.partnerReplyDueAt,
    usedAt: dispute.usedAt,
    defense: dispute.defense,
    accepted: dispute.accepted,
    bankDecision: dispute.bankDecision,
    outcome: dispute.outcome,
    seller: dispute.seller,
    terms: purchase && purchaseTermsOf(purchase).acceptance,
    purchaseEmailSentAt: await getPurchaseEmailSentAtUseCase({
      type: dispute.referenceType === 'booking' ? 'booking' : 'ticket_order',
      id: dispute.referenceId,
    }),
    partnerNotifiedAt: supportCase.createdAt,
    partnerRepliedAt: await getPartnerRepliedAtUseCase(supportCase.id),
    coverLimitMinor: limit === undefined ? 0 : limit,
  };
}
