import { recordCaseDisputeDefendedUseCase, type SupportCase } from '../../../../../domain/casework';
import { getPurchaseEmailSentAtUseCase } from '../../../../../domain/notifications';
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
  const reference = {
    type: dispute.referenceType === 'booking' ? 'booking' : 'ticket_order',
    id: dispute.referenceId,
  } as const;
  const purchase = await loadSupportPurchase(reference);
  const emailSentAt = await getPurchaseEmailSentAtUseCase(reference);
  await sendDisputeDefenseUseCase(
    dispute.id,
    agent.uid,
    buildDisputeDefense(dispute, purchase, { emailSentAt, addition })
  );
  const supportCase = await recordCaseDisputeDefendedUseCase(agent, caseId, addition);
  await recordCaseAudit(actor, 'case.dispute.defend', supportCase, { flags: ['stepUp'] });
  return supportCase;
}
