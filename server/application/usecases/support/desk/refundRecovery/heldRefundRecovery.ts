import { type CaseAgent, getHeldRecoveryCaseUseCase } from '../../../../../domain/casework';
import { getRefundRecoveryUseCase, type RefundRecovery } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { caseAgentOf } from '../caseAccess';

export interface HeldRefundRecovery {
  agent: CaseAgent;
  recovery: RefundRecovery;
}

/** Caso assumido por quem age e o reembolso dele: a posse vem antes de qualquer dinheiro (§7.3). */
export async function heldRefundRecovery(
  actor: StaffActor,
  caseId: string
): Promise<HeldRefundRecovery> {
  const agent = caseAgentOf(actor);
  const { linkId } = await getHeldRecoveryCaseUseCase(agent, caseId);
  const recovery = await getRefundRecoveryUseCase(linkId);
  // O caso só nasce depois do reembolso recusado gravado.
  if (!recovery) throw new Error(`refundRecovery ausente: ${linkId}`);
  return { agent, recovery };
}
