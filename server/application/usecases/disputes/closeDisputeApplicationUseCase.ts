import {
  getPartnerRepliedAtUseCase,
  recordCaseDisputeReturnedUseCase,
} from '../../../domain/casework';
import {
  type DisputeResult,
  type PaymentDispute,
  recordDisputeBankDecisionUseCase,
} from '../../../domain/payment';
import { settleRefundsByDisputeApplicationUseCase } from '../refunds/settleRefundsByDisputeApplicationUseCase';
import { notifyPurchaseReturned, notifySaleDisputed } from './disputeNotices';
import { endPurchaseAfterDispute } from './endPurchaseAfterDispute';
import { restorePurchaseAfterDispute } from './restorePurchaseAfterDispute';
import { settleDisputeApplicationUseCase } from './settleDisputeApplicationUseCase';

/**
 * O banco terminou. Perdida, ele já devolveu tudo ao comprador, e um reembolso que estava por fazer acaba
 * aqui. Com prova de uso, o Use Guide arca. Sem prova, o valor só sai do parceiro depois que ele teve o
 * prazo para contar o que aconteceu; se contou, quem decide é a equipe (D16, D56).
 */
export async function closeDisputeApplicationUseCase(
  dispute: PaymentDispute,
  result: DisputeResult
): Promise<void> {
  const decided = await recordDisputeBankDecisionUseCase(dispute.id, result);
  if (result === 'won') {
    const restored = await restorePurchaseAfterDispute(decided);
    await settleDisputeApplicationUseCase(decided, 'won', { restored });
    return;
  }
  await endPurchaseAfterDispute(decided);
  await settleRefundsByDisputeApplicationUseCase(decided.paymentIntentId);
  await notifyPurchaseReturned(decided);
  // Sem caso não há venda de parceiro (ex.: plano): a perda é da plataforma.
  if (decided.usedAt || !decided.caseId) {
    await settleDisputeApplicationUseCase(decided, 'lost_platform_absorbs');
    return;
  }
  const repliedAt = await getPartnerRepliedAtUseCase(decided.caseId);
  if (!repliedAt && Date.parse(decided.partnerReplyDueAt) <= Date.now()) {
    await settleDisputeApplicationUseCase(decided, 'lost_partner_pays');
    return;
  }
  // No Pix a decisão chega junto com o primeiro aviso: é aqui que o parceiro fica sabendo.
  await notifySaleDisputed(decided);
  await recordCaseDisputeReturnedUseCase(
    decided.caseId,
    decided.amountMinor,
    decided.partnerReplyDueAt
  );
}
