export type SupportPurchaseType = 'ticket_order' | 'booking';

export const SUPPORT_TOPICS = [
  'ticket_missing',
  'payment',
  'refund',
  'partner_problem',
  'payout',
  'other',
] as const;
/** Os assuntos que a pessoa escolhe; `app_failure` só a equipe abre; `dispute`, `deposit_refused` e `payout_refused`, só o sistema (D56, D57). */
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];

/** A compra sobre a qual a pessoa pede ajuda (D54): ela já vai junto, sem digitar número. */
export interface SupportSubject {
  type: SupportPurchaseType;
  id: string;
  code: string;
  title: string;
  /** Fuso do lugar do serviço (D28); vazio usa o da plataforma. */
  timeZone?: string;
}

/** Um fato encontrado pelo sistema antes de a pessoa escrever; não decide nada. */
export interface SupportCause {
  code: string;
  facts: Record<string, string | number>;
}

export interface SupportTicket {
  id: string;
  position: number;
  holderName: string;
}

export interface SupportDiagnosis {
  role: 'buyer' | 'seller';
  cause: SupportCause | null;
  /** Ingressos para a pessoa dizer qual não aparece; vazio quando a causa já foi encontrada. */
  choices: Omit<SupportTicket, 'id'>[];
  ticket: SupportTicket | null;
}

export interface SupportRequest {
  type: SupportPurchaseType;
  id: string;
  topic: SupportTopic;
  position?: number;
}

export interface SupportCase {
  id: string;
  /** Protocolo `AT-` (§9.6). */
  code: string;
  topic: SupportTopic | 'app_failure' | 'dispute' | 'deposit_refused' | 'payout_refused';
  /** `receiver`: recebeu um ingresso que quem comprou pediu de volta. */
  role: 'requester' | 'receiver';
  progress: 'received' | 'answered' | 'resolved';
  createdAt: string;
  updatedAt: string;
  subject: {
    /** `payment_account`: a conta de recebimento do parceiro, sem compra nem número. */
    type: SupportPurchaseType | 'payment_account';
    id: string | null;
    code: string;
    title: string;
    startsAt: string | null;
    timeZone: string | null;
    city: string | null;
  };
  cause: SupportCause | null;
  returnRequest: { dueAt: string; open: boolean } | null;
  /** Até quando uma mensagem reabre o atendimento resolvido. */
  reopenUntil: string | null;
  canWrite: boolean;
}

export interface SupportMessage {
  id: string;
  from: 'person' | 'team';
  teamName: string | null;
  text: string;
  at: string;
}

export interface SupportConversation extends SupportCase {
  messages: SupportMessage[];
}

/** O mesmo limite do backend. */
export const SUPPORT_MESSAGE_MAX_LENGTH = 1000;
