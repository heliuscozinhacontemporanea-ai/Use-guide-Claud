import type { AuditFlag } from '../../../../domain/audit';
import {
  CaseworkError,
  finishManualReturnUseCase,
  getPendingManualReturnUseCase,
  type ManualReturnReason,
  type SupportCase,
} from '../../../../domain/casework';
import { hasOtherStaffInRoleUseCase, type StaffActor, StaffError } from '../../../../domain/staff';
import { returnRequestedTicketUseCase } from '../../../../domain/ticketing';
import { notifyReturnedByTeam } from '../supportNotices';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/**
 * Devolução manual (D54, decisão 4): sem devolução nem resposta no prazo, ou com resposta que não se
 * sustenta. Quem pediu não executa, salvo quando só essa pessoa pode, com nova segunda etapa (§7.11).
 */
export async function returnTicketByTeamApplicationUseCase(
  actor: StaffActor,
  id: string,
  input: { reason: ManualReturnReason; note: string }
): Promise<SupportCase> {
  const agent = caseAgentOf(actor);
  const { request } = await getPendingManualReturnUseCase(agent, id);
  const flags: AuditFlag[] = [];
  if (request.askedBy === agent.uid) {
    if (await hasOtherStaffInRoleUseCase('supportLead', [agent.uid])) {
      throw new CaseworkError(
        'RETURN_SAME_PERSON',
        'Quem pediu a devolução não a executa: devolva o caso à fila.'
      );
    }
    if (!actor.recentSecondFactor) {
      throw new StaffError(
        'STEP_UP_REQUIRED',
        'Confirme a segunda etapa para decidir sem outra pessoa.'
      );
    }
    flags.push('noSecondPerson', 'stepUp');
  }
  const { newTicket, previousOwnerUid } = await returnRequestedTicketUseCase({
    ticketId: request.ticketId,
    actorUid: agent.uid,
    actorType: 'admin',
  });
  const supportCase = await finishManualReturnUseCase(agent, id, input);
  await recordCaseAudit(actor, 'case.return.manual', supportCase, {
    reason: input.reason,
    note: input.note,
    ...(flags.length ? { flags } : {}),
  });
  await notifyReturnedByTeam(supportCase, {
    buyerUid: newTicket.ownerUserId,
    receiverUid: previousOwnerUid,
  });
  return supportCase;
}
