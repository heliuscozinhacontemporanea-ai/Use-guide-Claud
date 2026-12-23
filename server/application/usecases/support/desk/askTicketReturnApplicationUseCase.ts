import {
  askTicketReturnUseCase,
  CaseworkError,
  getDeskCaseUseCase,
  type ReturnRequestHours,
  type ReturnRequestReason,
  type SupportCase,
} from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { getUserProfileUseCase } from '../../../../domain/users';
import { notifyReturnRequested } from '../supportNotices';
import { loadSupportPurchase } from '../supportPurchase';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/** Pede de volta o ingresso que está com outra pessoa, sem mostrar dados de ninguém (D54, decisão 4). */
export async function askTicketReturnApplicationUseCase(
  actor: StaffActor,
  id: string,
  input: { position: number; hours: ReturnRequestHours; reason: ReturnRequestReason }
): Promise<SupportCase> {
  const agent = caseAgentOf(actor);
  const { supportCase: current } = await getDeskCaseUseCase(agent, id);
  const purchase = await loadSupportPurchase(current.subject);
  const ticket =
    purchase.type === 'ticket_order'
      ? purchase.tickets.find((candidate) => candidate.position === input.position)
      : undefined;
  if (ticket?.status !== 'issued' || ticket.ownerUserId === purchase.buyerUid) {
    throw new CaseworkError(
      'RETURN_NOT_ASKED',
      'Este ingresso não está com outra pessoa ou já foi usado.'
    );
  }
  const receiver = await getUserProfileUseCase(ticket.ownerUserId);
  const supportCase = await askTicketReturnUseCase(agent, id, {
    ticketId: ticket.id,
    position: ticket.position,
    receiverUid: ticket.ownerUserId,
    receiverLocale: receiver?.preferredLocale ?? 'pt-BR',
    hours: input.hours,
    reason: input.reason,
  });
  await recordCaseAudit(actor, 'case.return.ask', supportCase, { reason: input.reason });
  await notifyReturnRequested(supportCase);
  return supportCase;
}
