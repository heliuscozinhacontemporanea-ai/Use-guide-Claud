import {
  type PixKeyProblem,
  recordCasePixKeyAskedAgainUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import { askAnotherRefundPixKeyUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { notifyPixKeyAskedAgain } from '../../../refunds/refundNotices';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

/** No banco apareceu outro nome, ou a chave não existe (D56): ninguém paga, e o comprador informa outra. */
export async function askAnotherPixKeyApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  reason: PixKeyProblem
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const waiting = await askAnotherRefundPixKeyUseCase(recovery.id);
  const supportCase = await recordCasePixKeyAskedAgainUseCase(agent, caseId, reason);
  await recordCaseAudit(actor, 'case.pix.askAnother', supportCase, { reason, flags: ['stepUp'] });
  await notifyPixKeyAskedAgain(waiting);
  return supportCase;
}
