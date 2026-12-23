import { claimCaseUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/** Assumir é a trava do caso: quem aprova dinheiro e a Operação técnica também assumem os da sua fila. */
export async function claimCaseApplicationUseCase(
  actor: StaffActor,
  id: string
): Promise<SupportCase> {
  const supportCase = await claimCaseUseCase(caseAgentOf(actor), id);
  await recordCaseAudit(actor, 'case.claim', supportCase);
  return supportCase;
}
