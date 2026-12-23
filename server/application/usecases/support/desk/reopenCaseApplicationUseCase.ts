import {
  type CaseReopenReason,
  reopenCaseUseCase,
  type SupportCase,
} from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

export async function reopenCaseApplicationUseCase(
  actor: StaffActor,
  id: string,
  reason: CaseReopenReason
): Promise<SupportCase> {
  const supportCase = await reopenCaseUseCase(caseAgentOf(actor), id, reason);
  await recordCaseAudit(actor, 'case.reopen', supportCase, { reason });
  return supportCase;
}
