import type { ClaimableSale } from './saleClaims';

/** Compra contestada no banco (D56), como a API devolve a cada lado. */
export type SaleRef = Pick<ClaimableSale, 'referenceType' | 'referenceId'>;

export interface BuyerDispute extends SaleRef {
  method: 'card' | 'pix';
  amountMinor: number;
  /** `returned`: o banco já devolveu o valor. `kept`: a compra voltou a valer. */
  status: 'open' | 'returned' | 'kept';
  openedAt: string;
  decidedAt: string | null;
}

export interface SellerDispute extends SaleRef {
  title: string;
  code: string;
  /** Ingressos ou pessoas. */
  units: number;
  timeZone: string | null;
  /** O que o comprador disse ao banco (código do Stripe). */
  reason: string;
  method: 'card' | 'pix';
  amountMinor: number;
  /** `deciding`: o banco deu razão ao comprador e falta decidir se o valor sai do parceiro. */
  status: 'open' | 'deciding' | 'closed';
  outcome: 'won' | 'lost_platform_absorbs' | 'lost_partner_pays' | null;
  /** Primeira entrada ou uso registrado: a prova. */
  usedAt: string | null;
  openedAt: string;
  replyDueAt: string;
  payoutMinor: number;
  paidOut: boolean;
  returnedAt: string | null;
  closedAt: string | null;
  caseId: string | null;
}
