import { finishRefundRecoveryCaseUseCase } from '../../../domain/casework';
import {
  markRefundRecoveryRefundedUseCase,
  type RefundSource,
  releaseRefundRecoveryPayoutUseCase,
} from '../../../domain/payment';
import { notifyRefundAccepted } from './refundNotices';

/** Depois de `completeRefundApplicationUseCase`: se este reembolso tinha falhado, a recuperação termina. */
export async function closeRefundRecoveryApplicationUseCase(
  source: RefundSource,
  providerRefundId: string,
  staffUid: string | null = null
): Promise<void> {
  const recovery = await markRefundRecoveryRefundedUseCase(source, providerRefundId);
  if (recovery?.status !== 'refunded') return;
  await releaseRefundRecoveryPayoutUseCase(recovery);
  if (recovery.caseId) {
    await finishRefundRecoveryCaseUseCase(recovery.caseId, 'refund_sent', staffUid);
  }
  await notifyRefundAccepted(recovery);
}
