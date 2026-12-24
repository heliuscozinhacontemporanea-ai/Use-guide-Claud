import { recordCaseDisputeDefendedUseCase, type SupportCase } from '../../../../../domain/casework';
import { sendDisputeDefenseUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { loadSupportPurchase } from '../../supportPurchase';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { buildDisputeDefense } from './disputeDefense';
import { heldDispute } from './heldDispute';

/** Envia a defesa ao banco (D56). `addition`: o que o parceiro contou, sem dado pessoal. */
export async function sendDisputeDefenseApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  addition: string
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const { agent, dispute } = await heldDispute(actor, caseId);
  const purchase = await loadSupportPurchase({
    type: dispute.referenceType === 'booking' ? 'booking' : 'ticket_order',
    id: dispute.referenceId,
  });
  await sendDisputeDefenseUseCase(
    dispute.id,
    agent.uid,
    buildDisputeDefense(dispute, purchase, addition)
  );
  const supportCase = await recordCaseDisputeDefendedUseCase(agent, caseId, addition);
  await recordCaseAudit(actor, 'case.dispute.defend', supportCase, { flags: ['stepUp'] });
  return supportCase;
}
