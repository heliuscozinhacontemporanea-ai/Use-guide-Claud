import {
  type DisputeAcceptReason,
  getDeskCaseUseCase,
  recordCaseDisputeAcceptedUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import { acceptDisputeUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { reconcileDisputeApplicationUseCase } from '../../../disputes/reconcileDisputeApplicationUseCase';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldDispute } from './heldDispute';

/** Desiste da defesa (D56): o banco encerra a favor do comprador, e não dá para voltar atrás. */
export async function acceptDisputeApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: { reason: DisputeAcceptReason; note: string }
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, dispute } = await heldDispute(actor, caseId);
  await acceptDisputeUseCase(dispute.id, agent.uid);
  const accepted = await recordCaseDisputeAcceptedUseCase(
    agent,
    caseId,
    decision.reason,
    decision.note
  );
  await recordCaseAudit(actor, 'case.dispute.accept', accepted, { ...decision, flags: ['stepUp'] });
  // O Stripe decide na hora: não espera o webhook, que repete sem efeito.
  await reconcileDisputeApplicationUseCase(dispute.id, dispute.paymentIntentId);
  return (await getDeskCaseUseCase(agent, caseId)).supportCase;
}
