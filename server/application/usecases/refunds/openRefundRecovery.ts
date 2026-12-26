import { openRefundRecoveryCaseUseCase } from '../../../domain/casework';
import {
  attachRefundRecoveryCaseUseCase,
  type RefundFailure,
  type RefundRecovery,
  recordRefundFailureUseCase,
} from '../../../domain/payment';
import { getUserProfileUseCase } from '../../../domain/users';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import type { SupportPurchase } from '../support/supportPurchase';
import { notifyRefundRefused } from './refundNotices';

/**
 * Reembolso que não saiu (D56): retém o repasse, abre o caso no Financeiro e, se o banco recusou, pede a
 * chave Pix ao comprador. O mesmo aviso do Stripe, repetido, só termina o que faltou.
 */
export async function openRefundRecovery(
  purchase: SupportPurchase,
  failure: Omit<RefundFailure, 'title'>
): Promise<RefundRecovery> {
  const { recovery, opened } = await recordRefundFailureUseCase({
    ...failure,
    title: purchase.subject.title,
  });
  if (!opened && (recovery.caseId || recovery.finishedAt)) return recovery;

  const profile = await getUserProfileUseCase(failure.recipientUid);
  const supportCase = await openRefundRecoveryCaseUseCase({
    topic: 'refund_rejected',
    linked: { type: 'refund_recovery', id: recovery.id },
    subject: purchase.subject,
    relatedUids: [failure.recipientUid, purchase.sellerUid].filter((uid): uid is string => !!uid),
    locale: profile?.preferredLocale ?? DEFAULT_LOCALE,
    cause: recovery.cause,
    needsKey: recovery.status === 'awaiting_key',
  });
  const attached = await attachRefundRecoveryCaseUseCase(recovery.id, supportCase.id);
  if (attached.status === 'awaiting_key') await notifyRefundRefused(attached);
  return attached;
}
