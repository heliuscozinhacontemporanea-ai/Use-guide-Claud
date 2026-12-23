/** Respostas de `/api/console` para a Busca e os Casos (D54), espelho das views do servidor (§7.9 regra 4). */

export type CaseTopic =
  'ticket_missing' | 'payment' | 'refund' | 'partner_problem' | 'other' | 'payout' | 'app_failure';

export type CaseQueue =
  | 'support1'
  | 'support2'
  | 'supportLead'
  | 'finance'
  | 'financeApprover'
  | 'trust'
  | 'partnerships'
  | 'legal'
  | 'ops';

export type CaseState = 'queued' | 'claimed' | 'waiting' | 'resolved';
export type CaseThread = 'requester' | 'receiver';
export type CaseView = 'mine' | 'queue' | 'waiting' | 'resolved';
export type CaseOutcome =
  'guidance' | 'returned' | 'returned_by_team' | 'app_failure_refund' | 'fixed';

export interface PurchaseRef {
  type: 'ticket_order' | 'booking';
  id: string;
}

export interface CaseSubject extends PurchaseRef {
  code: string;
  title: string;
  startsAt: string | null;
  timeZone: string | null;
  city: string | null;
}

export interface CaseCause {
  code: string;
  facts: Record<string, string | number>;
}

export interface CaseReturnRequest {
  position: number;
  reason: string;
  askedBy: string;
  askedAt: string;
  dueAt: string;
  status: 'asked' | 'answered' | 'returned' | 'expired' | 'kept';
}

export interface CaseRefundApproval {
  requestedBy: string;
  requestedAt: string;
  expiresAt: string;
  amountMinor: number;
  reason: string;
}

export interface CaseSummary {
  id: string;
  code: string;
  topic: CaseTopic;
  subject: CaseSubject;
  queue: CaseQueue;
  previousQueue: CaseQueue | null;
  state: CaseState;
  waitingFor: 'requester' | 'receiver' | 'ops' | null;
  assigneeUid: string | null;
  cause: CaseCause | null;
  dueAt: string;
  firstReplyAt: string | null;
  returnRequest: CaseReturnRequest | null;
  refundApproval: CaseRefundApproval | null;
  outcome: CaseOutcome | null;
  resolvedAt: string | null;
  reopenUntil: string | null;
  incidentId: string | null;
  parentId: string | null;
  createdAt: string;
}

/** Conta citada no console: o @ e o nome curto. */
export interface DeskPerson {
  uid: string;
  username: string | null;
  shortName: string | null;
}

export interface CaseMessage {
  id: string;
  from: 'person' | 'team';
  teamName: string | null;
  text: string;
  at: string;
}

export interface CaseEvent {
  id: string;
  type: string;
  at: string;
  /** `null`: o sistema ou quem pediu ajuda. */
  staffUid: string | null;
  params: Record<string, string | number>;
}

export interface ReadyReply {
  id: string;
  text: string;
}

export interface CaseDetail extends CaseSummary {
  /** O valor pago, quem comprou e os ingressos que estão com outra conta; `null` se a compra não existe mais. */
  purchase: {
    totalMinor: number;
    buyer: DeskPerson | null;
    transferred: { position: number; owner: DeskPerson | null }[];
  } | null;
  requester: DeskPerson | null;
  receiver: DeskPerson | null;
  staffNames: Record<string, string>;
  readyReplies: ReadyReply[];
  mine: boolean;
  canClaim: boolean;
  forwardTo: CaseQueue[];
  messages: CaseMessage[];
  receiverMessages: CaseMessage[];
  events: CaseEvent[];
}

export interface CasePageView {
  cases: CaseSummary[];
  nextCursor: string | null;
}

export interface CaseRow {
  id: string;
  code: string;
  topic: CaseTopic;
  state: CaseState;
  createdAt: string;
}

export interface PurchaseRow extends PurchaseRef {
  code: string;
  title: string;
  startsAt: string | null;
  timeZone: string | null;
  status: string;
  units: number;
  matchedTicket: {
    position: number;
    status: string;
    holder: DeskPerson | null;
    transferred: boolean;
  } | null;
  cases: CaseRow[];
}

export interface ConsoleSearchResult {
  purchases: PurchaseRow[];
  cases: CaseRow[];
  people: DeskPerson[];
}

export interface RecordTicket {
  position: number;
  holderName: string | null;
  owner: DeskPerson | null;
  status: string;
  transferred: boolean;
  since: string;
  linkExpiresAt: string | null;
}

export interface PurchaseRecord extends PurchaseRow {
  city: string | null;
  boughtAt: string;
  buyer: DeskPerson | null;
  payment: { method: string | null; totalMinor: number };
  refunds: { amountMinor: number; status: string; at: string }[];
  payout: {
    status: string;
    amountMinor: number;
    releaseAt: string;
    holdReasons: string[];
  } | null;
  tickets: RecordTicket[];
  transfer: { allowed: boolean; until: string | null } | null;
}

// Listas fechadas de motivo (§7.10 A09), iguais às do servidor: um teste confere.
export const RECORD_READ_REASONS = ['person_request', 'fraud_check', 'privacy_request'] as const;
export type RecordReadReason = (typeof RECORD_READ_REASONS)[number];
export const FORWARD_REASONS = [
  'above_limit',
  'parties_disagree',
  'fraud_suspected',
  'money',
  'legal',
  'no_return',
  'other',
] as const;
export type ForwardReason = (typeof FORWARD_REASONS)[number];
export const RETURN_REASONS = ['wrong_person', 'not_recognized', 'other'] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];
export const RETURN_HOURS = [12, 24, 48] as const;
export type ReturnHours = (typeof RETURN_HOURS)[number];
export const MANUAL_RETURN_REASONS = [
  'no_answer',
  'answer_without_ground',
  'account_taken',
] as const;
export type ManualReturnReason = (typeof MANUAL_RETURN_REASONS)[number];
export const APP_FAILURE_REASONS = [
  'ticket_not_issued',
  'ticket_wrong_data',
  'app_unavailable',
  'other',
] as const;
export type AppFailureReason = (typeof APP_FAILURE_REASONS)[number];
export const REOPEN_REASONS = ['new_information', 'wrong_decision', 'requested'] as const;
export type ReopenReason = (typeof REOPEN_REASONS)[number];
export const CONTACT_CHANNELS = ['whatsapp', 'email', 'phone'] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];
export const CONTACT_TOPICS = [
  'ticket_missing',
  'payment',
  'refund',
  'partner_problem',
  'other',
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CASE_NOTE_MAX = 300;
export const CASE_NOTE_MIN = 3;
export const CASE_MESSAGE_MAX = 1000;

export interface ReplyInput {
  text: string;
  thread: CaseThread;
  after: 'wait' | 'resolve';
}
export interface ForwardInput {
  to: CaseQueue;
  reason: ForwardReason;
  note: string;
}
export interface ReturnRequestInput {
  position: number;
  hours: ReturnHours;
  reason: ReturnReason;
}
export interface ManualReturnInput {
  reason: ManualReturnReason;
  note: string;
}
export interface AppFailureInput {
  reason: AppFailureReason;
  note: string;
}
export interface ContactInput {
  topic: ContactTopic;
  channel: ContactChannel;
  note: string;
}
export interface AppFailureRefund {
  case: CaseDetail | null;
  outcome: 'refunded' | 'awaiting_second_person';
}
