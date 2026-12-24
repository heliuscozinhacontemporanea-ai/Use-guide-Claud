import type { AuditFlag } from '../../../../../domain/audit';
import {
  type PixDeclineReason,
  recordCasePixDecidedUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import { decideRefundPixUseCase, PaymentDomainError } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { recordCaseAudit } from '../caseAudit';
import { assertCanDecideAlone, assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

export type RefundPixDecision =
  { approve: true } | { approve: false; reason: PixDeclineReason; note: string };

/** Segunda pessoa (D56): vê só a chave coberta. Aprovado ou recusado, o caso volta para quem pediu. */
export async function decideRefundPixApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: RefundPixDecision
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const requestedBy = recovery.approval?.requestedBy ?? null;
  const flags: AuditFlag[] = ['stepUp'];
  const alone = decision.approve && requestedBy === agent.uid;
  if (alone) {
    flags.push(
      await assertCanDecideAlone(
        actor,
        () =>
          new PaymentDomainError(
            'RECOVERY_SAME_PERSON',
            'Outra pessoa precisa aprovar este pagamento.',
            403
          )
      )
    );
  }
  await decideRefundPixUseCase(recovery.id, agent.uid, { approve: decision.approve, alone });
  const supportCase = await recordCasePixDecidedUseCase(agent, caseId, {
    approved: decision.approve,
    requestedBy,
    ...(decision.approve ? {} : { reason: decision.reason, note: decision.note }),
  });
  await recordCaseAudit(
    actor,
    decision.approve ? 'case.pix.approve' : 'case.pix.decline',
    supportCase,
    decision.approve
      ? { reason: recovery.cause, flags }
      : { reason: decision.reason, note: decision.note, flags }
  );
  return supportCase;
}
