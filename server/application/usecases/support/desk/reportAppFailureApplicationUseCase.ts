import { reportCaseFailureUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/** "Falha do app": abre o incidente para a Operação técnica, e o caso espera a correção. */
export async function reportAppFailureApplicationUseCase(
  actor: StaffActor,
  id: string,
  note: string
): Promise<SupportCase> {
  const supportCase = await reportCaseFailureUseCase(caseAgentOf(actor), id, note);
  await recordCaseAudit(actor, 'case.incident', supportCase, { note });
  return supportCase;
}
