import type { SupportDiagnosis } from '../../../application/usecases/support/diagnoseSupportCaseApplicationUseCase';
import type { CaseConversation, SupportCase } from '../../../domain/casework';
import { publicCodeWithPosition } from '../../../shared/kernel/publicCode';

const RETURN_OPEN = ['asked', 'answered', 'expired'];

/** O que a pessoa precisa saber do andamento; fila, prazo interno e quem cuida ficam no console. */
type CaseProgress = 'received' | 'answered' | 'resolved';

function progressOf(supportCase: SupportCase): CaseProgress {
  if (supportCase.state === 'resolved') return 'resolved';
  return supportCase.firstReplyAt ? 'answered' : 'received';
}

/** Montada campo a campo (§7.9): nenhuma conta, nome ou motivo interno sai para o app. */
export function supportCaseView(supportCase: SupportCase, uid: string) {
  const { subject, returnRequest } = supportCase;
  const receiver = supportCase.requesterUid !== uid;
  const until = receiver ? null : supportCase.reopenUntil;
  const reopenUntil = until && until > new Date().toISOString() ? until : null;
  return {
    id: supportCase.id,
    code: supportCase.code,
    topic: supportCase.topic,
    role: receiver ? ('receiver' as const) : ('requester' as const),
    progress: progressOf(supportCase),
    createdAt: supportCase.createdAt,
    updatedAt: supportCase.updatedAt,
    subject: {
      type: subject.type,
      // Quem recebeu um ingresso conhece o número do ingresso, não a compra de outra pessoa.
      id: receiver ? null : subject.id,
      code:
        receiver && returnRequest
          ? publicCodeWithPosition(subject.code, returnRequest.position)
          : subject.code,
      title: subject.title,
      startsAt: subject.startsAt,
      timeZone: subject.timeZone,
      city: subject.city,
    },
    cause: receiver ? null : supportCase.cause,
    returnRequest:
      receiver && returnRequest
        ? { dueAt: returnRequest.dueAt, open: RETURN_OPEN.includes(returnRequest.status) }
        : null,
    // Até quando uma mensagem reabre o atendimento resolvido; quem recebeu o ingresso não reabre.
    reopenUntil,
    canWrite: supportCase.state !== 'resolved' || reopenUntil !== null,
  };
}

export function conversationView(conversation: CaseConversation, uid: string) {
  return {
    ...supportCaseView(conversation.supportCase, uid),
    messages: conversation.messages.map(({ id, from, teamName, text, at }) => ({
      id,
      from,
      teamName,
      text,
      at,
    })),
  };
}

export function diagnosisView({ role, purchase, cause, choices }: SupportDiagnosis) {
  const ticket =
    purchase.type === 'ticket_order'
      ? purchase.tickets.find((item) => item.position === cause?.facts.position)
      : undefined;
  return {
    role,
    cause,
    choices,
    ticket: ticket
      ? { id: ticket.id, position: ticket.position, holderName: ticket.holderName }
      : null,
  };
}
