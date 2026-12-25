import { type CaseAgent, getHeldDisputeCaseUseCase } from '../../../../../domain/casework';
import { getDisputeUseCase, type PaymentDispute } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { caseAgentOf } from '../caseAccess';

/** Caso assumido por quem age e a contestação dele: a posse vem antes de qualquer decisão (§7.3). */
export async function heldDispute(
  actor: StaffActor,
  caseId: string
): Promise<{ agent: CaseAgent; dispute: PaymentDispute }> {
  const agent = caseAgentOf(actor);
  const { linkId } = await getHeldDisputeCaseUseCase(agent, caseId);
  const dispute = await getDisputeUseCase(linkId);
  // O caso só nasce depois da contestação gravada.
  if (!dispute) throw new Error(`paymentDispute ausente: ${linkId}`);
  return { agent, dispute };
}
