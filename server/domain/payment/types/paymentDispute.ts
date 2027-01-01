export type DisputeMethod = 'card' | 'pix';
export type DisputeResult = 'won' | 'lost';

/** Quem fica com o prejuízo quando o banco termina (D14, D16): a mesma regra do repasse. */
export type DisputeOutcome = 'won' | 'lost_platform_absorbs' | 'lost_partner_pays';

/**
 * `open`: com o banco ou à espera da defesa. `deciding`: o banco deu razão ao comprador, não há entrada
 * registrada e falta ouvir o parceiro. `closed`: o dinheiro já foi decidido.
 */
export type DisputeStatus = 'open' | 'deciding' | 'closed';

/** `paymentDisputes/{id}`: contestação de uma venda (D56). Classe Interna, só o servidor lê e grava. */
export interface PaymentDispute {
  id: string;
  paymentIntentId: string;
  /** Venda ('ticket_order', 'booking'); o payment não interpreta o valor. */
  referenceType: string;
  referenceId: string;
  buyerUid: string | null;
  sellerUid: string | null;
  /** Parte do parceiro nesta venda, e se ela já tinha sido repassada. `null` sem repasse. */
  seller: { amountMinor: number; paidOut: boolean } | null;
  /** Nome do evento ou da oferta, para os avisos (classe pública). */
  title: string;
  /** Número da compra (§9.6), ingressos ou pessoas e o fuso do serviço, para o parceiro achar a venda. */
  code: string;
  units: number;
  timeZone: string | null;
  method: DisputeMethod;
  amountMinor: number;
  /** Motivo do banco, como o Stripe envia (ex.: `fraudulent`). */
  reason: string;
  /** Consulta do banco, ainda sem tirar o dinheiro (`warning_*`): não dá para aceitar. */
  inquiry: boolean;
  status: DisputeStatus;
  openedAt: string;
  /** Prazo do banco para a defesa; `null` quando ele não aceita (Pix). */
  responseDueAt: string | null;
  /** Até quando o parceiro pode contar o que aconteceu. */
  partnerReplyDueAt: string;
  /** Primeira entrada registrada: a prova de uso. */
  usedAt: string | null;
  defense: { sentBy: string; sentAt: string } | null;
  accepted: { by: string; at: string } | null;
  bankDecision: { result: DisputeResult; at: string } | null;
  outcome: DisputeOutcome | null;
  closedAt: string | null;
  caseId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** O que o comprador vê: a compra parada, devolvida pelo banco ou valendo de novo. */
export interface BuyerDisputeView {
  referenceType: string;
  referenceId: string;
  method: DisputeMethod;
  amountMinor: number;
  status: 'open' | 'returned' | 'kept';
  openedAt: string;
  decidedAt: string | null;
}

/** O que o parceiro vê da venda contestada: a consequência e até quando pode ajudar. */
export interface SellerDisputeView {
  referenceType: string;
  referenceId: string;
  title: string;
  code: string;
  units: number;
  timeZone: string | null;
  /** O que o comprador disse ao banco (código do Stripe). */
  reason: string;
  method: DisputeMethod;
  amountMinor: number;
  status: DisputeStatus;
  outcome: DisputeOutcome | null;
  usedAt: string | null;
  openedAt: string;
  replyDueAt: string;
  /** Parte dele nesta venda, e se já tinha sido repassada: o que ele pode perder. */
  payoutMinor: number;
  paidOut: boolean;
  /** O banco já devolveu o valor ao comprador. */
  returnedAt: string | null;
  closedAt: string | null;
  /** Atendimento em que o parceiro conta o que aconteceu. */
  caseId: string | null;
}
