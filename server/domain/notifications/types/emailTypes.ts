import type { CancellationTerms } from '../../../shared/kernel/cancellationPolicy';

/** E-mails da compra (D56). Nenhum leva QR Code, código de segurança nem chave Pix. */
export type PurchaseEmailKind =
  'purchase_confirmed' | 'purchase_canceled' | 'purchase_rescheduled' | 'refund_refused';

export interface PurchaseEmailEntry {
  /** O mesmo ID nunca sai duas vezes. */
  id: string;
  recipientUid: string;
  kind: PurchaseEmailKind;
  /** Só a referência: endereço e conteúdo são lidos na hora do envio, e nada pessoal fica na fila. */
  purchase: { type: 'ticket_order' | 'booking'; id: string };
  /** Ingresso: o reembolso de que o e-mail fala. */
  refundId?: string;
  /** Quem vende cancelou a data, e a compra caiu junto. */
  dateCanceled?: boolean;
  createdAt: string;
  attempts: number;
}

export type EmailSenderName = 'purchases' | 'signIn';

export interface EmailMessage {
  sender: EmailSenderName;
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Repetir o envio com a mesma chave não entrega duas vezes. */
  idempotencyKey: string;
}

export interface PurchaseEmailLine {
  label: string | null;
  quantity: number;
  amountMinor: number;
}

/** O que o e-mail da compra mostra; quem junta é o caso de uso que conhece pedido e reserva. */
export interface PurchaseEmailData {
  /** Número da compra (AGENTS.md §9.6). */
  code: string;
  type: 'ticket_order' | 'booking';
  title: string;
  startsAt: string;
  timeZone: string | null;
  city: string | null;
  place: string | null;
  quantity: number;
  /** Só na reserva; o ingresso mostra um valor só, já com o cupom. */
  lines: PurchaseEmailLine[];
  subtotalMinor: number;
  discountMinor: number;
  promoCode: string | null;
  serviceFeeMinor: number;
  /** Taxa de transação da forma de pagar usada (D57). */
  paymentFeeMinor: number;
  totalMinor: number;
  paymentMethod: 'card' | 'pix' | 'other' | null;
  cancellation: CancellationTerms;
  /** CNPJ só com os números. */
  seller: { name: string; cnpj: string } | null;
  refund?: {
    at: string;
    amountMinor: number;
    dateCanceled: boolean;
    /** Só parte da compra foi cancelada. */
    partial: boolean;
  };
  /** Nova data: até quando dá para cancelar e receber tudo de volta. */
  rescheduleRefundUntil?: string;
}
