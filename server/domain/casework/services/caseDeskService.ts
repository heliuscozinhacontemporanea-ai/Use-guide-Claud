import type { Locale } from '../../../shared/kernel/locale';
import { CaseworkError } from '../errors/caseworkError';
import type { CasePage, CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import type { CaseContactChannel, CaseForwardReason, CaseReopenReason } from '../types/caseReasons';
import type {
  CaseEvent,
  CaseMessage,
  CaseOutcome,
  CaseQueue,
  CaseReturnRequest,
  CaseSubject,
  CaseThread,
  CaseTopic,
  SupportCase,
} from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import {
  caseForwardQueues,
  assertCanSee,
  assertHolds,
  backToWork,
  firstReplyDueAt,
  hasConflict,
  movesByStep,
  reopenUntil,
} from '../utils/caseRules';
import { newCase } from '../utils/newCase';

const EVENTS_LIMIT = 100;
const MESSAGES_LIMIT = 200;

/** O que aparece em cada aba da lista de casos do console. */
const CONTACT_QUEUES: readonly CaseQueue[] = ['support1', 'partnerships'];

export const CASE_VIEWS = ['mine', 'queue', 'waiting', 'resolved'] as const;
export type CaseView = (typeof CASE_VIEWS)[number];

export interface CaseDetail {
  supportCase: SupportCase;
  events: CaseEvent[];
  messages: CaseMessage[];
  receiverMessages: CaseMessage[];
}

export interface OpenCaseByTeamInput {
  topic: CaseTopic;
  subject: CaseSubject;
  requesterUid: string;
  relatedUids: readonly string[];
  locale: Locale;
  channel: CaseContactChannel;
  note: string;
}

/** O lado da equipe: fila, resposta, encaminhamento e fim do caso. */
export class CaseDeskService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Pelo prazo mais próximo. Caso ligado a uma conta da própria pessoa nem aparece. */
  async list(
    agent: CaseAgent,
    view: CaseView,
    page: { limit: number; cursor?: string }
  ): Promise<CasePage> {
    const queues = [...new Set([...agent.queues, ...agent.readQueues])];
    if (queues.length === 0) return { cases: [], nextCursor: null };
    const result = await this.store.listForStaff({
      queues,
      states:
        view === 'queue'
          ? ['queued']
          : view === 'waiting'
            ? ['waiting']
            : view === 'resolved'
              ? ['resolved']
              : ['claimed', 'waiting'],
      ...(view === 'mine' ? { assigneeUid: agent.uid } : {}),
      ...page,
    });
    return { ...result, cases: result.cases.filter((item) => !hasConflict(item, agent)) };
  }

  async detail(agent: CaseAgent, id: string): Promise<CaseDetail> {
    const supportCase = await this.get(id);
    assertCanSee(supportCase, agent);
    const [events, messages, receiverMessages] = await Promise.all([
      this.store.listEvents(id, EVENTS_LIMIT),
      this.store.listMessages(id, 'requester', MESSAGES_LIMIT),
      supportCase.returnRequest ? this.store.listMessages(id, 'receiver', MESSAGES_LIMIT) : [],
    ]);
    return { supportCase, events, messages, receiverMessages };
  }

  async get(id: string): Promise<SupportCase> {
    const supportCase = await this.store.get(id);
    if (!supportCase) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
    return supportCase;
  }

  /** Contato por fora do app: nasce com quem registrou, ou continua o que já estava aberto. */
  async openByTeam(agent: CaseAgent, input: OpenCaseByTeamInput): Promise<SupportCase> {
    // Nasce na fila de quem registrou: Parcerias também fala com o parceiro por fora do app.
    const queue = CONTACT_QUEUES.find((candidate) => agent.queues.includes(candidate));
    if (!queue) throw new CaseworkError('CASE_FORBIDDEN', 'O seu papel não registra contato.');
    if (agent.declaredUids.some((uid) => input.relatedUids.includes(uid))) {
      throw new CaseworkError('CONFLICT_OF_INTEREST', 'Esta compra é ligada a uma conta sua.');
    }
    const now = this.now();
    const at = now.toISOString();
    const contact = { channel: input.channel, note: input.note };
    const existing = (
      await this.store.listBySubject(input.subject.type, input.subject.id, 30)
    ).find(
      (item) =>
        item.requesterUid === input.requesterUid &&
        item.topic === input.topic &&
        item.state !== 'resolved'
    );
    if (existing) {
      return this.store.update(existing.id, (current) => ({
        next: { ...current, updatedAt: at },
        events: [caseEvent('contact', at, agent.uid, contact)],
      }));
    }
    return this.store.create(
      newCase({ ...input, queue, state: 'claimed', assigneeUid: agent.uid }, now),
      [
        caseEvent('opened', at, agent.uid, { topic: input.topic }),
        caseEvent('contact', at, agent.uid, contact),
      ],
      []
    );
  }

  claim(agent: CaseAgent, id: string): Promise<SupportCase> {
    const at = this.now().toISOString();
    return this.store.update(id, (current) => {
      assertCanSee(current, agent);
      if (!agent.queues.includes(current.queue)) {
        throw new CaseworkError('CASE_FORBIDDEN', 'Este caso está em outra fila.');
      }
      if (current.state === 'resolved') {
        throw new CaseworkError('CASE_RESOLVED', 'Este caso já foi resolvido.');
      }
      if (current.assigneeUid === agent.uid) return null;
      if (current.assigneeUid) {
        throw new CaseworkError('CASE_ALREADY_CLAIMED', 'Outra pessoa assumiu este caso.');
      }
      return {
        next: { ...current, state: 'claimed', assigneeUid: agent.uid, updatedAt: at },
        events: [caseEvent('claimed', at, agent.uid)],
      };
    });
  }

  release(agent: CaseAgent, id: string): Promise<SupportCase> {
    const at = this.now().toISOString();
    return this.store.update(id, (current) => {
      assertHolds(current, agent);
      return {
        next: { ...current, state: 'queued', waitingFor: null, assigneeUid: null, updatedAt: at },
        events: [caseEvent('released', at, agent.uid)],
      };
    });
  }

  /** Resposta no app. Para quem pediu, dá para aguardar ou resolver; para quem recebeu, só aguardar. */
  reply(
    agent: CaseAgent,
    id: string,
    input: { text: string; thread: CaseThread; after: 'wait' | 'resolve' }
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      assertHolds(current, agent);
      if (input.thread === 'receiver' && !current.returnRequest) {
        throw new CaseworkError('RETURN_NOT_ASKED', 'Ninguém recebeu pedido de devolução.');
      }
      const resolving = input.after === 'resolve' && input.thread === 'requester';
      // Caso aberto pelo sistema só termina com a decisão do dinheiro.
      if (resolving && current.linked) {
        throw new CaseworkError('CASE_QUEUE_INVALID', 'Este caso termina com a decisão, não aqui.');
      }
      return {
        next: {
          ...current,
          firstReplyAt: current.firstReplyAt ?? (input.thread === 'requester' ? at : null),
          ...(resolving
            ? {
                ...resolvedFields('guidance', now),
                returnRequest: closedReturnRequest(current.returnRequest),
              }
            : { state: 'waiting' as const, waitingFor: input.thread }),
          updatedAt: at,
        },
        events: [
          caseEvent('replied', at, agent.uid, { thread: input.thread }),
          ...(resolving ? [caseEvent('resolved', at, agent.uid, { outcome: 'guidance' })] : []),
        ],
        messages: [
          {
            thread: input.thread,
            from: 'team',
            authorUid: agent.uid,
            teamName: agent.name,
            text: input.text,
            at,
          },
        ],
      };
    });
  }

  /** `allowed`: filas para onde o papel passa adiante, montadas pela aplicação (D44 §5.4). */
  forward(
    agent: CaseAgent,
    id: string,
    input: { to: CaseQueue; reason: CaseForwardReason; note: string },
    allowed: readonly CaseQueue[]
  ): Promise<SupportCase> {
    const at = this.now().toISOString();
    return this.store.update(id, (current) => {
      assertHolds(current, agent);
      const known = movesByStep(current) ? [] : [...allowed, ...caseForwardQueues(current)];
      if (input.to === current.queue || !known.includes(input.to)) {
        throw new CaseworkError('CASE_QUEUE_INVALID', 'O caso não pode ir para esta fila.');
      }
      return {
        next: {
          ...current,
          queue: input.to,
          previousQueue: current.queue,
          state: 'queued',
          waitingFor: null,
          assigneeUid: null,
          updatedAt: at,
        },
        events: [
          caseEvent('forwarded', at, agent.uid, {
            from: current.queue,
            to: input.to,
            reason: input.reason,
            note: input.note,
          }),
        ],
      };
    });
  }

  reopen(agent: CaseAgent, id: string, reason: CaseReopenReason): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      assertCanSee(current, agent);
      if (current.state !== 'resolved') return null;
      if (!current.reopenUntil || at > current.reopenUntil) {
        throw new CaseworkError('CASE_REOPEN_ENDED', 'O prazo de 7 dias para reabrir terminou.');
      }
      return {
        next: {
          ...current,
          state: 'claimed',
          assigneeUid: agent.uid,
          outcome: null,
          resolvedAt: null,
          reopenUntil: null,
          dueAt: firstReplyDueAt(now, current.subject.startsAt),
          updatedAt: at,
        },
        events: [caseEvent('reopened', at, agent.uid, { reason })],
      };
    });
  }

  /** Falha do app: abre o incidente para a Operação técnica, um por caso (D54, decisão 5). */
  async openIncident(
    parent: SupportCase,
    input: { staffUid: string | null; note: string }
  ): Promise<SupportCase> {
    if (parent.incidentId) return this.get(parent.incidentId);
    const now = this.now();
    const at = now.toISOString();
    const incident = await this.store.create(
      newCase(
        {
          topic: 'app_failure',
          subject: parent.subject,
          requesterUid: null,
          relatedUids: parent.relatedUids,
          locale: parent.locale,
          queue: 'ops',
          cause: parent.cause,
          parentId: parent.id,
        },
        now
      ),
      [
        caseEvent('opened', at, input.staffUid, {
          topic: 'app_failure',
          from: parent.code,
          note: input.note,
        }),
      ],
      []
    );
    await this.store.update(parent.id, (current) =>
      current.incidentId
        ? null
        : {
            next: { ...current, incidentId: incident.id, updatedAt: at },
            events: [caseEvent('incident_opened', at, input.staffUid, { code: incident.code })],
          }
    );
    return incident;
  }

  /** "Falha do app": abre o incidente e deixa o caso esperando a correção. */
  async reportFailure(agent: CaseAgent, id: string, note: string): Promise<SupportCase> {
    const current = await this.get(id);
    assertHolds(current, agent);
    if (current.topic === 'app_failure') {
      throw new CaseworkError('CASE_QUEUE_INVALID', 'Este caso já é um incidente técnico.');
    }
    await this.openIncident(current, { staffUid: agent.uid, note });
    return this.store.update(id, (latest) => ({
      next: { ...latest, state: 'waiting', waitingFor: 'ops' },
    }));
  }

  /** Corrigido: fecha o incidente e avisa o caso que o abriu. */
  async fixIncident(agent: CaseAgent, id: string, note: string): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    const incident = await this.store.update(id, (current) => {
      assertHolds(current, agent);
      if (current.topic !== 'app_failure') {
        throw new CaseworkError('CASE_QUEUE_INVALID', 'Este caso não é um incidente técnico.');
      }
      return {
        next: { ...current, ...resolvedFields('fixed', now), updatedAt: at },
        events: [caseEvent('incident_fixed', at, agent.uid, { code: current.code, note })],
      };
    });
    if (incident.parentId) {
      await this.store.update(incident.parentId, (current) => ({
        next: {
          ...current,
          ...(current.waitingFor === 'ops' ? backToWork(current) : {}),
          updatedAt: at,
        },
        events: [caseEvent('incident_fixed', at, agent.uid, { code: incident.code, note })],
      }));
    }
    return incident;
  }
}

/** Resolvido sem devolver: o ingresso continua com quem recebeu, e o pedido termina. */
function closedReturnRequest(request: CaseReturnRequest | null): CaseReturnRequest | null {
  if (!request || request.status === 'returned') return request;
  return { ...request, status: 'kept' };
}

/** Campos de um caso que termina agora, com 7 dias para reabrir. */
export function resolvedFields(
  outcome: CaseOutcome,
  now: Date
): Pick<
  SupportCase,
  'state' | 'waitingFor' | 'outcome' | 'resolvedAt' | 'reopenUntil' | 'refundApproval'
> {
  return {
    state: 'resolved',
    waitingFor: null,
    outcome,
    resolvedAt: now.toISOString(),
    reopenUntil: reopenUntil(now),
    refundApproval: null,
  };
}
