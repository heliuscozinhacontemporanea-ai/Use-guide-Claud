import { releaseCaseUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

export async function releaseCaseApplicationUseCase(
  actor: StaffActor,
  id: string
): Promise<SupportCase> {
  const supportCase = await releaseCaseUseCase(caseAgentOf(actor), id);
  await recordCaseAudit(actor, 'case.release', supportCase);
  return supportCase;
}
