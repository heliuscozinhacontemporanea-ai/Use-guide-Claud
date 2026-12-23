import type { Locale } from '../../../shared/kernel/locale';
import { CaseworkError } from '../errors/caseworkError';
import type { CaseChange, CaseStorePort } from '../ports/caseStorePort';
import {
  CASE_LIST_MAX,
  type CaseCause,
  type CaseMessage,
  type CaseQueue,
  type CaseSubject,
  type CaseThread,
  type CaseTopic,
  type SupportCase,
} from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { backToWork, firstReplyDueAt } from '../utils/caseRules';
import { newCase } from '../utils/newCase';

const MESSAGES_LIMIT = 200;

export interface OpenCaseInput {
  topic: CaseTopic;
  subject: CaseSubject;
  requesterUid: string;
  /** Contas ligadas além de quem pede: o parceiro do serviço, por exemplo. */
  relatedUids: readonly string[];
  locale: Locale;
  queue: CaseQueue;
  cause: CaseCause | null;
  message: string;
}

export interface CaseConversation {
  supportCase: SupportCase;
  thread: CaseThread;
  messages: CaseMessage[];
}

export interface TransferredTicket {
  orderId: string;
  position: number;
  toUid: string;
  /** @ de quem recebeu, que é público. */
  username: string | null;
}

/** O lado de quem pede ajuda: abrir, conversar e acompanhar (D54). */
export class CaseService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** O ingresso contestado mudou de conta pelo app: fica no histórico dos atendimentos abertos dele. */
  async ticketTransferred(input: TransferredTicket): Promise<void> {
    const at = this.now().toISOString();
    const cases = await this.store.listBySubject('ticket_order', input.orderId, CASE_LIST_MAX);
    const open = cases.filter(
      (item) => item.topic === 'ticket_missing' && item.state !== 'resolved'
    );
    for (const item of open) {
      await this.store.update(item.id, (current) => ({
        next: {
          ...current,
          relatedUids: [...new Set([...current.relatedUids, input.toUid])],
          updatedAt: at,
        },
        events: [
          caseEvent('transferred', at, null, {
            position: input.position,
            ...(input.username ? { username: input.username } : {}),
          }),
        ],
      }));
    }
  }

  /** Um caso aberto por assunto e compra: pedir de novo continua a mesma conversa. */
  async open(input: OpenCaseInput): Promise<{ supportCase: SupportCase; created: boolean }> {
    const existing = (
      await this.store.listBySubject(input.subject.type, input.subject.id, CASE_LIST_MAX)
    ).find(
      (candidate) =>
        candidate.requesterUid === input.requesterUid &&
        candidate.topic === input.topic &&
        candidate.state !== 'resolved'
    );
    if (existing) {
      const { supportCase } = await this.write(existing.id, input.requesterUid, input.message);
      return { supportCase, created: false };
    }
    const now = this.now();
    const at = now.toISOString();
    const supportCase = await this.store.create(
      newCase(input, now),
      [
        caseEvent('opened', at, null, { topic: input.topic }),
        ...(input.cause ? [caseEvent('cause', at, null, { code: input.cause.code })] : []),
      ],
      [
        {
          thread: 'requester',
          from: 'person',
          authorUid: input.requesterUid,
          teamName: null,
          text: input.message,
          at,
        },
      ]
    );
    return { supportCase, created: true };
  }

  listMine(uid: string): Promise<SupportCase[]> {
    return this.store.listByParticipant(uid, CASE_LIST_MAX);
  }

  listBySubject(type: CaseSubject['type'], id: string): Promise<SupportCase[]> {
    return this.store.listBySubject(type, id, CASE_LIST_MAX);
  }

  /** Inexistente e de outra pessoa respondem igual: o protocolo não revela nada (§9.6). */
  async conversation(id: string, uid: string): Promise<CaseConversation> {
    const supportCase = await this.store.get(id);
    const thread = supportCase ? threadOf(supportCase, uid) : null;
    if (!supportCase || !thread) throw notFound();
    return {
      supportCase,
      thread,
      messages: await this.store.listMessages(id, thread, MESSAGES_LIMIT),
    };
  }

  /** Mensagem de quem pediu ajuda ou de quem recebeu o ingresso. */
  async write(id: string, uid: string, text: string): Promise<CaseConversation> {
    const now = this.now();
    let thread: CaseThread = 'requester';
    const supportCase = await this.store.update(id, (current) => {
      const mine = threadOf(current, uid);
      if (!mine) throw notFound();
      thread = mine;
      return mine === 'requester'
        ? requesterWrote(current, uid, text, now)
        : receiverWrote(current, uid, text, now);
    });
    return {
      supportCase,
      thread,
      messages: await this.store.listMessages(id, thread, MESSAGES_LIMIT),
    };
  }

  erasePerson(uid: string): Promise<number> {
    return this.store.erasePerson(uid);
  }
}

function notFound(): CaseworkError {
  return new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
}

export function threadOf(supportCase: SupportCase, uid: string): CaseThread | null {
  if (supportCase.requesterUid === uid) return 'requester';
  return supportCase.returnRequest?.receiverUid === uid ? 'receiver' : null;
}

function requesterWrote(current: SupportCase, uid: string, text: string, now: Date): CaseChange {
  const at = now.toISOString();
  const message = {
    thread: 'requester' as const,
    from: 'person' as const,
    authorUid: uid,
    teamName: null,
    text,
    at,
  };
  if (current.state === 'resolved') {
    if (!current.reopenUntil || at > current.reopenUntil) {
      throw new CaseworkError(
        'CASE_REOPEN_ENDED',
        'Este atendimento terminou. Peça ajuda de novo para abrir outro.'
      );
    }
    return {
      next: {
        ...current,
        state: 'queued',
        assigneeUid: null,
        outcome: null,
        resolvedAt: null,
        reopenUntil: null,
        firstReplyAt: null,
        dueAt: firstReplyDueAt(now, current.subject.startsAt),
        updatedAt: at,
      },
      events: [caseEvent('reopened', at, null)],
      messages: [message],
    };
  }
  return {
    next: {
      ...current,
      ...(current.waitingFor === 'requester' ? backToWork(current) : {}),
      updatedAt: at,
    },
    events: [caseEvent('message', at, null)],
    messages: [message],
  };
}

/** A resposta de quem recebeu volta para quem pediu a devolução avaliar (D54, decisão 4). */
function receiverWrote(current: SupportCase, uid: string, text: string, now: Date): CaseChange {
  const at = now.toISOString();
  const request = current.returnRequest;
  if (current.state === 'resolved' || !request) {
    throw new CaseworkError('CASE_RESOLVED', 'Este atendimento já terminou.');
  }
  const firstAnswer = request.status === 'asked' || request.status === 'expired';
  return {
    next: {
      ...current,
      ...(current.waitingFor === 'receiver' ? backToWork(current) : {}),
      returnRequest: firstAnswer ? { ...request, status: 'answered' } : request,
      updatedAt: at,
    },
    events: firstAnswer
      ? [caseEvent('return_answered', at, null, { position: request.position })]
      : [],
    messages: [{ thread: 'receiver', from: 'person', authorUid: uid, teamName: null, text, at }],
  };
}
