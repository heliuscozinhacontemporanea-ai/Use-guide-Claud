import type {
  CaseEvent,
  CaseMessage,
  CaseQueue,
  CaseState,
  CaseSubject,
  CaseThread,
  CaseTopic,
  NewCaseEvent,
  NewCaseMessage,
  SupportCase,
} from '../types/supportCase';

/** O que muda num caso, gravado de uma vez: o caso, o histórico e a conversa. */
export interface CaseChange {
  next: SupportCase;
  events?: NewCaseEvent[];
  messages?: NewCaseMessage[];
}

export type NewCase = Omit<SupportCase, 'id' | 'code'>;

export interface CaseListQuery {
  /** Filas da pessoa; o Firestore aceita até 30 valores no `in`. */
  queues: readonly CaseQueue[];
  states: readonly CaseState[];
  assigneeUid?: string;
  limit: number;
  cursor?: string;
}

export interface CasePage {
  cases: SupportCase[];
  nextCursor: string | null;
}

export interface CaseStorePort {
  /** Sorteia o protocolo e grava tudo numa transação. */
  create(input: NewCase, events: NewCaseEvent[], messages: NewCaseMessage[]): Promise<SupportCase>;
  get(id: string): Promise<SupportCase | null>;
  /** `change` roda dentro da transação; `null` não grava nada. */
  update(id: string, change: (current: SupportCase) => CaseChange | null): Promise<SupportCase>;
  listByParticipant(uid: string, limit: number): Promise<SupportCase[]>;
  listBySubject(type: CaseSubject['type'], id: string, limit: number): Promise<SupportCase[]>;
  /** Abertos destes assuntos, sem ordem. */
  listOpenByTopics(topics: readonly CaseTopic[], limit: number): Promise<SupportCase[]>;
  listForStaff(query: CaseListQuery): Promise<CasePage>;
  /** Pedidos de devolução vencidos e ainda abertos. */
  listOverdueReturns(nowIso: string, limit: number): Promise<SupportCase[]>;
  findByReturnTicket(ticketId: string): Promise<SupportCase | null>;
  listEvents(id: string, limit: number): Promise<CaseEvent[]>;
  listMessages(id: string, thread: CaseThread, limit: number): Promise<CaseMessage[]>;
  /** Exclusão de conta (§7.5): apaga a conversa da pessoa e tira o uid; o caso fica, sem dado pessoal. */
  erasePerson(uid: string): Promise<number>;
}
