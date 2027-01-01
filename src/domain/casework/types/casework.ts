/** Respostas de `/api/console` para a Busca e os Casos (D54), espelho das views do servidor (§7.9 regra 4). */

export type CaseTopic =
  | 'ticket_missing'
  | 'payment'
  | 'refund'
  | 'partner_problem'
  | 'other'
  | 'payout'
  | 'app_failure'
  | 'refund_rejected'
  | 'partner_pix'
  | 'dispute'
  | 'deposit_refused'
  | 'refund_outside_app'
  | 'payment_unmatched'
  | 'stripe_events'
  | 'stripe_fees'
  | 'payout_refused';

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
  | 'guidance'
  | 'returned'
  | 'returned_by_team'
  | 'app_failure_refund'
  | 'fixed'
  | 'refund_sent'
  | 'paid_by_pix'
  | 'settled_by_dispute'
  | 'dispute_won'
  | 'dispute_platform_pays'
  | 'dispute_partner_pays'
  | 'bank_account_fixed'
  | 'purchase_canceled'
  | 'purchase_kept'
  | 'purchase_kept_pix'
  | 'payment_returned'
  | 'stripe_back'
  | 'stripe_fees_match'
  | 'payout_unblocked';

export interface PurchaseRef {
  type: 'ticket_order' | 'booking';
  id: string;
}

export interface CaseSubject {
  /** `payment_account`: a conta de recebimento de um parceiro; `system`: o próprio app. Os dois sem número. */
  type: PurchaseRef['type'] | 'payment_account' | 'system';
  id: string;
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
  waitingFor: 'requester' | 'receiver' | 'ops' | 'pix_key' | 'bank' | null;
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

export type PixKeyKind = 'email' | 'phone' | 'random';

/** Reembolso que não chegou ao comprador, visto por quem está com o caso; a chave vem só coberta. */
export interface RefundRecoveryDesk {
  /** `partner`: a parte de quem vendeu, numa compra devolvida fora do app (D57). */
  recipient: 'buyer' | 'partner';
  /** Razão social de quem vendeu; `null` no reembolso ou quando ainda não a temos. */
  sellerName: string | null;
  amountMinor: number;
  status:
    | 'retry'
    | 'retrying'
    | 'awaiting_key'
    | 'key_received'
    | 'approval_pending'
    | 'approved'
    | 'paid'
    | 'refunded'
    | 'settled_by_dispute';
  cause: 'bank' | 'balance' | 'dispute' | 'provider' | 'outside_refund';
  /** Motivo do Stripe, como código. */
  failureReason: string | null;
  requestedAt: string;
  failedAt: string;
  pixKey: { kind: PixKeyKind; masked: string; receivedAt: string } | null;
  approval: {
    requestedBy: string;
    requestedAt: string;
    decidedBy?: string;
    decidedAt?: string;
  } | null;
  payment: { paidBy: string; paidAt: string; transactionCode: string } | null;
  /** Conferido no Stripe ao abrir; `null` quando ele não respondeu ou não há o que decidir. */
  checks: {
    alreadyReturnedMinor: number;
    returnedToBalance: boolean;
    noOtherRefund: boolean;
    notDisputed: boolean;
  } | null;
}

/** A chave inteira, por poucos minutos (AGENTS.md §7.6): nunca vai para a store. */
export interface RevealedPixKey {
  kind: PixKeyKind;
  value: string;
  /** Nome que o banco precisa mostrar: quem comprou ou a razão social de quem vendeu. */
  holderName: string;
  visibleForSeconds: number;
}

/** Compra contestada no banco (D56), sem nenhum ID do Stripe. */
export interface DisputeDesk {
  method: 'card' | 'pix';
  amountMinor: number;
  /** Motivo do banco, como o Stripe envia. */
  reason: string;
  /** Consulta do banco, ainda sem tirar o dinheiro: não dá para aceitar. */
  inquiry: boolean;
  /** `deciding`: o banco deu razão ao comprador e falta decidir quem fica sem o valor. */
  status: 'open' | 'deciding' | 'closed';
  openedAt: string;
  /** Prazo do banco para a defesa; `null` quando ele não aceita (Pix). */
  responseDueAt: string | null;
  partnerReplyDueAt: string;
  /** Primeira entrada registrada: a prova de uso. */
  usedAt: string | null;
  defense: { sentBy: string; sentAt: string } | null;
  accepted: { by: string; at: string } | null;
  bankDecision: { result: 'won' | 'lost'; at: string } | null;
  outcome: 'won' | 'lost_platform_absorbs' | 'lost_partner_pays' | null;
  /** Parte do parceiro nesta venda, e se já foi repassada. */
  seller: { amountMinor: number; paidOut: boolean } | null;
  terms: { version: string; acceptedAt: string } | null;
  /** Quando saiu o e-mail com os dados da compra. */
  purchaseEmailSentAt: string | null;
  partnerNotifiedAt: string;
  partnerRepliedAt: string | null;
  /** Até quanto esta pessoa decide que o Use Guide cobre; `null` é sem teto, 0 é não decide. */
  coverLimitMinor: number | null;
}

/** Valor devolvido pelo painel do Stripe, com a compra ainda valendo no app (D56). */
export interface OutsideRefundDesk {
  refundedMinor: number;
  paidMinor: number;
  /** Por que a compra não pode ser cancelada; `null`: pode. */
  cancelBlock: 'partial' | 'used' | 'payout_sent' | null;
  canDecide: boolean;
  /**
   * Por que a compra não pode ser mantida; `null`: pode. `transfer`: o Stripe não repassa mais a parte do
   * parceiro. `limit`: o valor passa da alçada de quem lê e é com o Aprovador.
   */
  keepBlock: 'transfer' | 'limit' | null;
  /** Sem transferência, a parte do parceiro sai por Pix (D57); `null` quando o Stripe ainda repassa. */
  partnerPix: {
    amountMinor: number;
    /** 48 h depois do serviço. */
    from: string;
    /** `held`: reclamação, contestação ou prova do serviço seguram a venda. */
    block: 'early' | 'held' | 'limit' | null;
  } | null;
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
  /** Só no caso de reembolso recusado (D56). */
  refundRecovery: RefundRecoveryDesk | null;
  /** Só no caso de compra contestada no banco (D56). */
  dispute: DisputeDesk | null;
  /** Só no caso de reembolso feito fora do app (D56). */
  outsideRefund: OutsideRefundDesk | null;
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
    expectedAt: string;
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
export const OUTSIDE_REFUND_REASONS = ['buyer_asked', 'agreement', 'by_mistake', 'other'] as const;
export type OutsideRefundReason = (typeof OUTSIDE_REFUND_REASONS)[number];
export interface OutsideRefundInput {
  reason: OutsideRefundReason;
  note: string;
}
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

export const PIX_DECLINE_REASONS = ['return_again', 'does_not_match', 'other'] as const;
export type PixDeclineReason = (typeof PIX_DECLINE_REASONS)[number];
export const PIX_KEY_PROBLEMS = ['other_name', 'key_not_found'] as const;
export type PixKeyProblem = (typeof PIX_KEY_PROBLEMS)[number];

export const DISPUTE_ACCEPT_REASONS = ['buyer_right', 'no_evidence', 'other'] as const;
export type DisputeAcceptReason = (typeof DISPUTE_ACCEPT_REASONS)[number];
export const DISPUTE_CONCLUSIONS = ['no_proof', 'proof_outside_app'] as const;
export type DisputeConclusion = (typeof DISPUTE_CONCLUSIONS)[number];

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
export interface DisputeAcceptInput {
  reason: DisputeAcceptReason;
  note: string;
}
export interface DisputeConcludeInput {
  reason: DisputeConclusion;
  note: string;
}
export type PixDecision =
  { approve: true } | { approve: false; reason: PixDeclineReason; note: string };
export interface RefundRetry {
  case: CaseDetail | null;
  outcome: 'refunded' | 'waiting_bank' | 'refused';
}
