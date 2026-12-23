import { type CaseThread, replyCaseUseCase, type SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { notifyCaseReply } from '../supportNotices';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/** O texto fica na conversa, e não na Auditoria: ele pode ter dado da pessoa. */
export async function replyCaseApplicationUseCase(
  actor: StaffActor,
  id: string,
  input: { text: string; thread: CaseThread; after: 'wait' | 'resolve' }
): Promise<SupportCase> {
  const supportCase = await replyCaseUseCase(caseAgentOf(actor), id, input);
  await recordCaseAudit(actor, 'case.reply', supportCase, { reason: input.after });
  await notifyCaseReply(
    supportCase,
    input.thread === 'requester'
      ? supportCase.requesterUid
      : (supportCase.returnRequest?.receiverUid ?? null)
  );
  return supportCase;
}
