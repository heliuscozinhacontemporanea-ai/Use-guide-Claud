import { fixCaseIncidentUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

export async function fixIncidentApplicationUseCase(
  actor: StaffActor,
  id: string,
  note: string
): Promise<SupportCase> {
  const incident = await fixCaseIncidentUseCase(caseAgentOf(actor), id, note);
  await recordCaseAudit(actor, 'case.incident.fixed', incident, { note });
  return incident;
}
