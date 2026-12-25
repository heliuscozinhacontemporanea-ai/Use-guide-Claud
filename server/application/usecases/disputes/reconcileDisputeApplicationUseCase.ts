import { openDisputeCaseUseCase } from '../../../domain/casework';
import {
  attachDisputeCaseUseCase,
  getPaymentReferenceUseCase,
  getPayoutEntryForReferenceUseCase,
  type PaymentDispute,
  trackDisputeUseCase,
} from '../../../domain/payment';
import { getUserProfileUseCase } from '../../../domain/users';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import { findSupportPurchase, type SupportPurchase, unitsOf } from '../support/supportPurchase';
import { closeDisputeApplicationUseCase } from './closeDisputeApplicationUseCase';
import { notifyPurchaseDisputed, notifySaleDisputed } from './disputeNotices';
import { proofOfUseAt } from './disputedPurchase';
import { openDisputeApplicationUseCase } from './openDisputeApplicationUseCase';

/**
 * Qualquer aviso do Stripe sobre uma contestação passa por aqui (D56): trava a compra, abre o caso do
 * Financeiro, avisa as duas pessoas e, se o banco já decidiu, encerra. Avisos repetidos ou fora de ordem
 * dão no mesmo resultado, porque vale a situação lida agora no Stripe.
 */
export async function reconcileDisputeApplicationUseCase(
  disputeId: string,
  paymentIntentId: string
): Promise<void> {
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (!reference) {
    console.error(
      { domain: 'payment', operation: 'dispute.reconcile' },
      'Contestação de um pagamento que o app não registrou'
    );
    return;
  }
  const { referenceType, referenceId } = reference;
  const purchase = await findSupportPurchase(referenceType, referenceId);
  const entry = await getPayoutEntryForReferenceUseCase(referenceType, referenceId);
  const { dispute: tracked, result } = await trackDisputeUseCase(disputeId, {
    paymentIntentId,
    referenceType,
    referenceId,
    buyerUid: purchase?.buyerUid ?? reference.payerUid ?? null,
    sellerUid: purchase?.sellerUid ?? null,
    title: purchase?.subject.title ?? '',
    code: purchase?.subject.code ?? '',
    units: purchase ? unitsOf(purchase) : 0,
    timeZone: purchase?.subject.timeZone ?? null,
    usedAt: purchase ? await proofOfUseAt(purchase) : null,
    // Repasse cancelado fica com valor zero: vale o que estava gravado antes.
    seller:
      entry && entry.status !== 'canceled'
        ? { amountMinor: entry.partnerAmountMinor, paidOut: entry.status === 'released' }
        : null,
  });
  if (tracked.status === 'closed') return;
  if (!tracked.bankDecision) await openDisputeApplicationUseCase(paymentIntentId);
  const dispute = purchase ? await withCase(tracked, purchase) : tracked;
  if (result) return closeDisputeApplicationUseCase(dispute, result);
  await notifyPurchaseDisputed(dispute);
  await notifySaleDisputed(dispute);
}

async function withCase(
  dispute: PaymentDispute,
  purchase: SupportPurchase
): Promise<PaymentDispute> {
  if (dispute.caseId) return dispute;
  const seller = purchase.sellerUid ? await getUserProfileUseCase(purchase.sellerUid) : null;
  const supportCase = await openDisputeCaseUseCase({
    linked: { type: 'dispute', id: dispute.id },
    subject: purchase.subject,
    sellerUid: purchase.sellerUid,
    relatedUids: [purchase.buyerUid, ...(purchase.sellerUid ? [purchase.sellerUid] : [])],
    locale: seller?.preferredLocale ?? DEFAULT_LOCALE,
    amountMinor: dispute.amountMinor,
    dueAt: dispute.responseDueAt ?? dispute.partnerReplyDueAt,
  });
  return attachDisputeCaseUseCase(dispute.id, supportCase.id);
}
