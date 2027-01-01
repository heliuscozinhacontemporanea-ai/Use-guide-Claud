import {
  getDeskCaseUseCase,
  recordCaseRefundRetriedUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import { retryRefundRecoveryUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { closeRefundRecoveryApplicationUseCase } from '../../../refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from '../../../refunds/completeRefundApplicationUseCase';
import { notifyRefundRefused } from '../../../refunds/refundNotices';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

export type RefundRetryOutcome = 'refunded' | 'waiting_bank' | 'refused';

/** Nova devolução pelo Stripe, no mesmo cartão ou conta (D56). A resposta final pode vir só no webhook. */
export async function retryRefundApplicationUseCase(
  actor: StaffActor,
  caseId: string
): Promise<{ supportCase: SupportCase; outcome: RefundRetryOutcome }> {
  assertMoneyStepUp(actor);
  const { agent, recovery: before } = await heldRefundRecovery(actor, caseId);
  const { recovery, status } = await retryRefundRecoveryUseCase(before.id);
  const audited = async (supportCase: SupportCase, outcome: RefundRetryOutcome) => {
    await recordCaseAudit(actor, 'case.refund.retry', supportCase, {
      reason: before.cause,
      flags: ['stepUp'],
    });
    return { supportCase, outcome };
  };

  const waiting = await recordCaseRefundRetriedUseCase(agent, caseId, {
    refusedAgain: status === 'failed',
    needsKey: recovery.status === 'awaiting_key',
  });
  if (status === 'failed') {
    if (recovery.status === 'awaiting_key' && before.cause !== 'bank') {
      await notifyRefundRefused(recovery);
    }
    return audited(waiting, 'refused');
  }
  if (status !== 'succeeded' || !recovery.providerRefundId) return audited(waiting, 'waiting_bank');

  // Concluído na hora: não espera o webhook, que repete sem efeito.
  await completeRefundApplicationUseCase(recovery.source, {
    reference: recovery.providerRefundId,
    amountMinor: recovery.amountMinor,
  });
  await closeRefundRecoveryApplicationUseCase(
    recovery.source,
    recovery.providerRefundId,
    agent.uid
  );
  const { supportCase } = await getDeskCaseUseCase(agent, caseId);
  return audited(supportCase, 'refunded');
}
