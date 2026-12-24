import { recordCasePixRequestedUseCase, type SupportCase } from '../../../../../domain/casework';
import { requestRefundPixUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

/** Primeira das duas pessoas (D56): o caso vai para quem aprova. */
export async function requestRefundPixApplicationUseCase(
  actor: StaffActor,
  caseId: string
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const { cause, amountMinor } = await requestRefundPixUseCase(recovery.id, agent.uid);
  const supportCase = await recordCasePixRequestedUseCase(agent, caseId, amountMinor);
  await recordCaseAudit(actor, 'case.pix.request', supportCase, {
    reason: cause,
    flags: ['stepUp'],
  });
  return supportCase;
}
