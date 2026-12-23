import {
  type CaseForwardReason,
  type CaseQueue,
  forwardCaseUseCase,
  type SupportCase,
} from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { caseAgentOf, forwardQueuesOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

export async function forwardCaseApplicationUseCase(
  actor: StaffActor,
  id: string,
  input: { to: CaseQueue; reason: CaseForwardReason; note: string }
): Promise<SupportCase> {
  const supportCase = await forwardCaseUseCase(
    caseAgentOf(actor),
    id,
    input,
    forwardQueuesOf(actor)
  );
  await recordCaseAudit(actor, 'case.forward', supportCase, {
    reason: input.reason,
    note: input.note,
  });
  return supportCase;
}
