import { recordCasePaidByPixUseCase, type SupportCase } from '../../../../../domain/casework';
import {
  markRefundPaidByPixUseCase,
  releaseRefundRecoveryPayoutUseCase,
} from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { completeRefundApplicationUseCase } from '../../../refunds/completeRefundApplicationUseCase';
import { notifyRefundPaidByPix } from '../../../refunds/refundNotices';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

/**
 * O Pix saiu (D56): a compra fica reembolsada, o repasse desce e o comprador recebe o aviso. Se algo falhar no
 * meio, marcar de novo com o mesmo código termina o que faltou.
 */
export async function markRefundPaidByPixApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  transactionCode: string
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const paid = await markRefundPaidByPixUseCase(recovery.id, agent.uid, transactionCode);
  await completeRefundApplicationUseCase(paid.source, {
    reference: transactionCode,
    amountMinor: paid.amountMinor,
  });
  await releaseRefundRecoveryPayoutUseCase(paid);
  const supportCase = await recordCasePaidByPixUseCase(agent, caseId, paid.amountMinor);
  await recordCaseAudit(actor, 'case.pix.paid', supportCase, {
    reason: paid.cause,
    flags: ['stepUp'],
  });
  await notifyRefundPaidByPix(paid);
  return supportCase;
}
