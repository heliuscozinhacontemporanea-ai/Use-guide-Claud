import type { Locale } from '../../../shared/kernel/locale';
import type { CaseCauseCode } from './caseCauses';

/**
 * Assuntos do "Pedir ajuda" (D54). `payout` vem do parceiro e `app_failure`, da própria equipe.
 * O sistema abre `refund_rejected`, quando um reembolso não chega ao comprador, `dispute`, quando o comprador
 * contesta a compra no banco, e `deposit_refused`, quando o banco do parceiro devolve um depósito. A
 * conferência com o Stripe abre `refund_outside_app`, `payment_unmatched` (D56) e `stripe_fees` (D57); o
 * vigia dos avisos abre `stripe_events` (D56). O job dos repasses abre `payout_refused`, quando um envio é
 * recusado por mais de 24 h (D57). `partner_pix` nasce da decisão de pagar o parceiro por fora do
 * Stripe (D57).
 */
export const CASE_TOPICS = [
  'ticket_missing',
  'payment',
  'refund',
  'partner_problem',
  'other',
  'payout',
  'app_failure',
  'refund_rejected',
  'dispute',
  'deposit_refused',
  'refund_outside_app',
  'payment_unmatched',
  'stripe_events',
  'stripe_fees',
  'payout_refused',
  'partner_pix',
] as const;
export type CaseTopic = (typeof CASE_TOPICS)[number];

/** Filas (D44 §5.2). Cada papel da equipe atende as suas; a tabela papel → fila fica na aplicação. */
export const CASE_QUEUES = [
  'support1',
  'support2',
  'supportLead',
  'finance',
  'financeApprover',
  'trust',
  'partnerships',
  'legal',
  'ops',
] as const;
export type CaseQueue = (typeof CASE_QUEUES)[number];

export type CaseState = 'queued' | 'claimed' | 'waiting' | 'resolved';

export type CasePurchaseType = 'ticket_order' | 'booking';

/**
 * A compra ou a conta de recebimento de que o caso trata; `system`, quando é do próprio app. O nome é o
 * público, guardado na abertura.
 */
export interface CaseSubject {
  type: CasePurchaseType | 'payment_account' | 'system';
  id: string;
  /** Número da compra (§9.6); vazio quando o caso não é de uma compra. */
  code: string;
  title: string;
  startsAt: string | null;
  timeZone: string | null;
  city: string | null;
}

/**
 * O que o sistema encontrou, como código e fatos sem dado pessoal (o @ é público). A tela traduz; a causa
 * não decide nada.
 */
export interface CaseCause {
  code: CaseCauseCode;
  facts: Record<string, string | number>;
}

export type ReturnRequestStatus = 'asked' | 'answered' | 'returned' | 'expired' | 'kept';

/** Pedido de devolução a quem recebeu o ingresso (D54, decisão 4). */
export interface CaseReturnRequest {
  /** Documento do ingresso com quem recebeu; muda a cada transferência. */
  ticketId: string;
  position: number;
  receiverUid: string;
  reason: string;
  askedBy: string;
  askedAt: string;
  dueAt: string;
  status: ReturnRequestStatus;
}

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

/** A compra de um atendimento: o que tem número e pode ter a ficha aberta. */
export type CasePurchaseSubject = CaseSubject & { type: CasePurchaseType };

/** O que o caso trata em outro domínio, por código: o atendimento não o interpreta. */
export interface CaseLink {
  type:
    | 'refund_recovery'
    | 'dispute'
    | 'payment_account'
    | 'outside_refund'
    | 'unmatched_payment'
    | 'stripe_events'
    | 'stripe_fees'
    | 'payout_refused';
  id: string;
}

/** Reembolso à espera da segunda pessoa (a partir de R$ 20.000, D44 §4.6). */
export interface CaseRefundApproval {
  requestedBy: string;
  requestedAt: string;
  expiresAt: string;
  /** Centavos (§1). */
  amountMinor: number;
  reason: string;
}

/**
 * `cases/{id}`: classe Interna, só o servidor lê e grava. Não guarda nome, e-mail nem o que a pessoa
 * escreveu; a conversa fica na subcoleção `messages` (Confidencial).
 */
export interface SupportCase {
  id: string;
  /** Protocolo `AT-XXXX-XXXX` (§9.6). */
  code: string;
  topic: CaseTopic;
  subject: CaseSubject;
  /** Quem pediu ajuda; `null` no incidente técnico, que é da equipe, e depois da exclusão da conta. */
  requesterUid: string | null;
  /** Quem lê a conversa no app: quem pediu e, na devolução, quem recebeu o ingresso. */
  participantUids: string[];
  /** Contas ligadas ao caso (comprador, parceiro, quem recebeu): conflito de interesse (§7.11). */
  relatedUids: string[];
  locale: Locale;
  queue: CaseQueue;
  /** Fila de onde o caso veio: quem não responde ao comprador devolve o caso para lá. */
  previousQueue: CaseQueue | null;
  state: CaseState;
  /** `pix_key`: quem recebe ainda não informou a chave; `bank`: a nova tentativa está no banco (D56). */
  waitingFor: 'requester' | 'receiver' | 'ops' | 'pix_key' | 'bank' | null;
  assigneeUid: string | null;
  cause: CaseCause | null;
  /** Prazo interno da primeira resposta: 24 h, ou o início do serviço se vier antes. Nunca para. */
  dueAt: string;
  firstReplyAt: string | null;
  returnRequest: CaseReturnRequest | null;
  refundApproval: CaseRefundApproval | null;
  outcome: CaseOutcome | null;
  resolvedAt: string | null;
  /** Até quando uma mensagem de quem pediu reabre o caso. */
  reopenUntil: string | null;
  /** Incidente técnico aberto por este caso, e o caso que abriu o incidente. */
  incidentId: string | null;
  parentId: string | null;
  linked: CaseLink | null;
  createdAt: string;
  updatedAt: string;
}

/** `cases/{id}/events`: o que aconteceu, na ordem. Classe Interna. */
export interface CaseEvent {
  id: string;
  type: CaseEventType;
  at: string;
  /** `null`: o sistema ou quem pediu ajuda. */
  staffUid: string | null;
  params: Record<string, string | number>;
}

export type CaseEventType =
  | 'opened'
  | 'contact'
  | 'cause'
  | 'claimed'
  | 'released'
  | 'replied'
  | 'message'
  | 'forwarded'
  | 'transferred'
  | 'return_asked'
  | 'return_answered'
  | 'return_expired'
  | 'returned'
  | 'returned_by_team'
  | 'incident_opened'
  | 'incident_fixed'
  | 'refund_requested'
  | 'refunded'
  | 'refund_refused'
  | 'pix_key_asked'
  | 'pix_key_received'
  | 'pix_key_asked_again'
  | 'pix_requested'
  | 'pix_approved'
  | 'pix_declined'
  | 'pix_paid'
  | 'refund_retried'
  | 'dispute_opened'
  | 'dispute_defended'
  | 'dispute_accepted'
  | 'dispute_returned'
  | 'deposit_refused'
  | 'outside_refund_found'
  | 'unmatched_payment_found'
  | 'stripe_alert'
  | 'stripe_fee_found'
  | 'payout_refused'
  | 'resolved'
  | 'reopened';

export type NewCaseEvent = Omit<CaseEvent, 'id'>;

/** De quem é a conversa: quem pediu ajuda e quem recebeu o ingresso não leem um ao outro. */
export type CaseThread = 'requester' | 'receiver';

/** `cases/{id}/messages`: Confidencial. A equipe aparece só pelo primeiro nome. */
export interface CaseMessage {
  id: string;
  thread: CaseThread;
  from: 'person' | 'team';
  authorUid: string;
  /** Primeiro nome da pessoa da equipe. */
  teamName: string | null;
  text: string;
  at: string;
}

export type NewCaseMessage = Omit<CaseMessage, 'id'>;

export const CASE_MESSAGE_MAX_LENGTH = 1000;
export const CASE_NOTE_MAX_LENGTH = 300;
/** Prazos do pedido de devolução (CA11 aprovada): sempre antes do início do serviço. */
export const RETURN_REQUEST_HOURS = [12, 24, 48] as const;
export type ReturnRequestHours = (typeof RETURN_REQUEST_HOURS)[number];
export const FIRST_REPLY_HOURS = 24;
export const REOPEN_DAYS = 7;
export const REFUND_APPROVAL_HOURS = 24;
export const CASE_LIST_MAX = 30;
