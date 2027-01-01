import { buildPublicCode } from '../../../shared/kernel/publicCode';
import { CaseworkError } from '../errors/caseworkError';
import type {
  CaseChange,
  CaseListQuery,
  CasePage,
  CaseStorePort,
  NewCase,
} from '../ports/caseStorePort';
import type {
  CaseEvent,
  CaseMessage,
  CaseSubject,
  CaseThread,
  CaseTopic,
  NewCaseEvent,
  NewCaseMessage,
  SupportCase,
} from '../types/supportCase';
import { threadsOfPerson, withoutPerson } from '../utils/caseErasure';

/** Só para testes (AGENTS.md §2.2 item 7). */
export class InMemoryCaseStore implements CaseStorePort {
  readonly cases = new Map<string, SupportCase>();
  readonly events = new Map<string, CaseEvent[]>();
  readonly messages = new Map<string, CaseMessage[]>();
  private sequence = 0;

  async create(
    input: NewCase,
    events: NewCaseEvent[],
    messages: NewCaseMessage[]
  ): Promise<SupportCase> {
    this.sequence += 1;
    const id = `case_${this.sequence}`;
    const body = String(this.sequence + 1).padStart(8, '2');
    const supportCase = { ...input, id, code: buildPublicCode('case', body) };
    this.cases.set(id, supportCase);
    this.append(id, events, messages);
    return supportCase;
  }

  async get(id: string): Promise<SupportCase | null> {
    return this.cases.get(id) ?? null;
  }

  async update(
    id: string,
    change: (current: SupportCase) => CaseChange | null
  ): Promise<SupportCase> {
    const current = this.cases.get(id);
    if (!current) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
    const result = change(current);
    if (!result) return current;
    this.cases.set(id, result.next);
    this.append(id, result.events ?? [], result.messages ?? []);
    return result.next;
  }

  async listByParticipant(uid: string, limit: number): Promise<SupportCase[]> {
    return this.all()
      .filter((item) => item.participantUids.includes(uid))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, limit);
  }

  async listBySubject(
    type: CaseSubject['type'],
    id: string,
    limit: number
  ): Promise<SupportCase[]> {
    return this.all()
      .filter((item) => item.subject.type === type && item.subject.id === id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async listOpenByTopics(topics: readonly CaseTopic[], limit: number): Promise<SupportCase[]> {
    return this.all()
      .filter((item) => topics.includes(item.topic) && item.state !== 'resolved')
      .slice(0, limit);
  }

  async listForStaff(query: CaseListQuery): Promise<CasePage> {
    const cases = this.all()
      .filter(
        (item) =>
          query.queues.includes(item.queue) &&
          query.states.includes(item.state) &&
          (!query.assigneeUid || item.assigneeUid === query.assigneeUid)
      )
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    return { cases: cases.slice(0, query.limit), nextCursor: null };
  }

  async listOverdueReturns(nowIso: string, limit: number): Promise<SupportCase[]> {
    return this.all()
      .filter(
        (item) => item.returnRequest?.status === 'asked' && item.returnRequest.dueAt <= nowIso
      )
      .slice(0, limit);
  }

  async findByReturnTicket(ticketId: string): Promise<SupportCase | null> {
    return this.all().find((item) => item.returnRequest?.ticketId === ticketId) ?? null;
  }

  async listEvents(id: string, limit: number): Promise<CaseEvent[]> {
    return (this.events.get(id) ?? []).slice(0, limit);
  }

  async listMessages(id: string, thread: CaseThread, limit: number): Promise<CaseMessage[]> {
    return (this.messages.get(id) ?? []).filter((item) => item.thread === thread).slice(-limit);
  }

  async erasePerson(uid: string): Promise<number> {
    const touched = this.all().filter((item) => item.relatedUids.includes(uid));
    for (const item of touched) {
      const threads = threadsOfPerson(item, uid);
      this.messages.set(
        item.id,
        (this.messages.get(item.id) ?? []).filter((message) => !threads.includes(message.thread))
      );
      this.cases.set(item.id, withoutPerson(item, uid));
    }
    return touched.length;
  }

  private all(): SupportCase[] {
    return [...this.cases.values()];
  }

  private append(id: string, events: NewCaseEvent[], messages: NewCaseMessage[]): void {
    const nextId = (kind: string, size: number) => `${id}_${kind}_${size}`;
    const storedEvents = this.events.get(id) ?? [];
    for (const event of events) {
      storedEvents.push({ ...event, id: nextId('event', storedEvents.length) });
    }
    this.events.set(id, storedEvents);
    const storedMessages = this.messages.get(id) ?? [];
    for (const message of messages) {
      storedMessages.push({ ...message, id: nextId('message', storedMessages.length) });
    }
    this.messages.set(id, storedMessages);
  }
}
