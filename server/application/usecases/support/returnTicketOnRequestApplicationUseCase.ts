import {
  CaseworkError,
  getCaseConversationUseCase,
  recordTicketReturnedUseCase,
  type SupportCase,
} from '../../../domain/casework';
import { createNotificationUseCase } from '../../../domain/notifications';
import { returnRequestedTicketUseCase } from '../../../domain/ticketing';

/** Quem recebeu toca em "Devolver ingresso" no pedido da equipe (D54, decisão 4). */
export async function returnTicketOnRequestApplicationUseCase(
  uid: string,
  caseId: string
): Promise<SupportCase> {
  const { supportCase, thread } = await getCaseConversationUseCase(caseId, uid);
  const request = supportCase.returnRequest;
  const open = request && ['asked', 'answered', 'expired'].includes(request.status);
  if (thread !== 'receiver' || !open) {
    throw new CaseworkError('RETURN_NOT_ASKED', 'Não há pedido de devolução em aberto.');
  }
  const { newTicket } = await returnRequestedTicketUseCase({
    ticketId: request.ticketId,
    actorUid: uid,
    actorType: 'user',
  });
  const updated = await recordTicketReturnedUseCase(request.ticketId);
  await createNotificationUseCase({
    recipientUid: newTicket.ownerUserId,
    type: 'ticket_returned',
    params: { event: newTicket.eventSnapshot?.title || '' },
    link: { screen: 'tickets' },
  }).catch(() => undefined);
  return updated ?? supportCase;
}
