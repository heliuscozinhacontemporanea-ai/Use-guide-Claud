import { getDeskCaseUseCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';
import { type CaseDeskView, toCaseDeskView } from './caseDeskView';

/** Abrir o atendimento fica na Auditoria por 1 ano; o motivo é o próprio caso (§7.10, A09). */
export async function getDeskCaseApplicationUseCase(
  actor: StaffActor,
  id: string
): Promise<CaseDeskView> {
  const detail = await getDeskCaseUseCase(caseAgentOf(actor), id);
  await recordCaseAudit(actor, 'case.open', detail.supportCase, { retention: 'read' });
  return toCaseDeskView(actor, detail);
}
