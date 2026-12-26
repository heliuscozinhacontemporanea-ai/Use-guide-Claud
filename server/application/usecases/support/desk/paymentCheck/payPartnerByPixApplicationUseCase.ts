import {
  CaseworkError,
  finishPaymentCheckCaseUseCase,
  type OutsideRefundReason,
  openRefundRecoveryCaseUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import {
  attachRefundRecoveryCaseUseCase,
  getPayoutEntryForReferenceUseCase,
  getRefundedTotalUseCase,
  getSellerIdentityUseCase,
  openPartnerShareUseCase,
} from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { getUserProfileUseCase } from '../../../../../domain/users';
import { DEFAULT_LOCALE } from '../../../../../shared/kernel/locale';
import { notifyPartnerPixKeyNeeded } from '../../../refunds/refundNotices';
import type { SupportPurchase } from '../../supportPurchase';
import { recordCaseAudit } from '../caseAudit';
import { heldPaymentCheck } from './heldPaymentCheck';
import { outsideRefundLimitsOf } from './outsideRefundRules';

/**
 * A compra continua valendo, mas o valor já voltou ao comprador e o Stripe não transfere mais a parte do
 * parceiro (D57): o Use Guide paga por Pix. Este caso termina e nasce outro, que pede a chave ao parceiro e
 * segue os passos do reembolso recusado, com duas pessoas.
 */
export async function payPartnerByPixApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: { reason: OutsideRefundReason; note: string }
): Promise<SupportCase> {
  const held = await heldPaymentCheck(actor, caseId, 'refund_outside_app');
  const { purchase, agent } = held;
  const refund = await getRefundedTotalUseCase(held.paymentIntentId);
  const { partnerPix } = await outsideRefundLimitsOf(purchase, refund);
  if (!partnerPix || partnerPix.block !== null) {
    throw new CaseworkError(
      'REFUND_NOT_AVAILABLE',
      'A parte do parceiro só sai por Pix 48 h depois do serviço, sem nada retendo a venda.'
    );
  }
  if (held.coverLimitMinor !== null && refund.refundedMinor > held.coverLimitMinor) {
    throw new CaseworkError(
      'REFUND_ABOVE_LIMIT',
      'O valor passa da sua alçada. Encaminhe ao Aprovador financeiro.'
    );
  }
  const asked = await askPartnerKey(purchase);
  const finished = await finishPaymentCheckCaseUseCase(
    caseId,
    asked ? 'purchase_kept_pix' : 'purchase_kept',
    { staffUid: agent.uid, ...decision }
  );
  await recordCaseAudit(actor, 'case.outsideRefund.payPartner', finished, {
    ...decision,
    flags: ['stepUp'],
  });
  return finished;
}

/** Repetir termina o que faltou. `false`: dívidas do CNPJ consumiram a venda, e não há o que pagar. */
async function askPartnerKey(purchase: SupportPurchase): Promise<boolean> {
  const { subject } = purchase;
  const entry = await getPayoutEntryForReferenceUseCase(subject.type, subject.id);
  const seller = entry && (await getSellerIdentityUseCase(entry.accountKey));
  if (!seller) {
    throw new CaseworkError('REFUND_NOT_AVAILABLE', 'A conta de quem vendeu não foi encontrada.');
  }
  const recovery = await openPartnerShareUseCase({
    referenceType: subject.type,
    referenceId: subject.id,
    recipientUid: seller.ownerUid,
    title: subject.title,
  });
  if (!recovery) return false;
  if (recovery.caseId) return true;
  const profile = await getUserProfileUseCase(seller.ownerUid);
  const supportCase = await openRefundRecoveryCaseUseCase({
    topic: 'partner_pix',
    linked: { type: 'refund_recovery', id: recovery.id },
    subject,
    relatedUids: [purchase.buyerUid, seller.ownerUid],
    locale: profile?.preferredLocale ?? DEFAULT_LOCALE,
    cause: recovery.cause,
    needsKey: true,
  });
  await notifyPartnerPixKeyNeeded(
    await attachRefundRecoveryCaseUseCase(recovery.id, supportCase.id)
  );
  return true;
}
