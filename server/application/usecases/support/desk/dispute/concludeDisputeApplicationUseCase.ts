import {
  type DisputeConclusion,
  getPartnerRepliedAtUseCase,
  type SupportCase,
} from '../../../../../domain/casework';
import {
  assertCanConcludeDisputeUseCase,
  type DisputeOutcome,
  PaymentDomainError,
} from '../../../../../domain/payment';
import { type StaffActor, StaffError } from '../../../../../domain/staff';
import { settleDisputeApplicationUseCase } from '../../../disputes/settleDisputeApplicationUseCase';
import { disputeCoverLimitOf } from '../caseAccess';
import { recordCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldDispute } from './heldDispute';

const OUTCOME: Record<DisputeConclusion, Exclude<DisputeOutcome, 'won'>> = {
  no_proof: 'lost_partner_pays',
  proof_outside_app: 'lost_platform_absorbs',
};

/**
 * Contestação perdida sem entrada registrada (D16, D56): sem prova, o valor sai do parceiro; com prova de
 * fora do app, o Use Guide cobre, dentro da alçada de quem decide.
 */
export async function concludeDisputeApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: { reason: DisputeConclusion; note: string }
): Promise<SupportCase> {
  assertMoneyStepUp(actor);
  const limit = disputeCoverLimitOf(actor);
  if (limit === undefined) {
    throw new StaffError('FORBIDDEN', 'O seu papel não conclui contestações.');
  }
  const { agent, dispute } = await heldDispute(actor, caseId);
  const outcome = OUTCOME[decision.reason];
  const covered = dispute.seller?.amountMinor ?? dispute.amountMinor;
  if (outcome === 'lost_platform_absorbs' && limit !== null && covered > limit) {
    throw new PaymentDomainError(
      'DISPUTE_ABOVE_LIMIT',
      'O valor passa da sua alçada. Encaminhe ao Aprovador financeiro.',
      403
    );
  }
  const replied = (await getPartnerRepliedAtUseCase(caseId)) !== null;
  await assertCanConcludeDisputeUseCase(dispute.id, outcome, replied);
  const supportCase = await settleDisputeApplicationUseCase(dispute, outcome, {
    by: { staffUid: agent.uid, ...decision },
  });
  if (!supportCase) throw new Error(`caso ausente na contestação ${dispute.id}`);
  await recordCaseAudit(actor, 'case.dispute.conclude', supportCase, {
    ...decision,
    flags: ['stepUp'],
  });
  return supportCase;
}
