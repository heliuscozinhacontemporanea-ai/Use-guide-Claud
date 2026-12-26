import type { EventCancellationPolicy } from '../../../shared/utils/cancellationPolicy';
import type { TranslatedTextView } from '../../../shared/utils/localizedText';
import type { ServiceFeeMode } from '../../../shared/utils/platformFees';

export type MoneyMinor = number;

export type TicketTypeKind = 'paid' | 'free';

export type TicketTypeStatus = 'draft' | 'on_sale' | 'paused' | 'sold_out' | 'ended' | 'archived';

export type PublicTicketSaleStatus = 'not_started' | 'on_sale' | 'sold_out' | 'ended';

export type TicketOrderStatus =
  | 'pending_payment'
  | 'payment_processing'
  | 'paid'
  | 'payment_failed'
  | 'expired'
  | 'canceled'
  | 'partially_refunded'
  | 'refunded'
  | 'chargeback';

export type TicketStatus =
  | 'reserved'
  | 'issued'
  | 'checked_in'
  | 'transferred'
  | 'disputed'
  | 'refund_pending'
  | 'refunded'
  | 'canceled'
  | 'void'
  | 'expired';

export type RefundStatus = 'requested' | 'pending_provider' | 'approved' | 'failed' | 'rejected';

export interface TicketType {
  id: string;
  occurrenceId: string;
  eventListingId: string;
  name: string;
  description?: TranslatedTextView;
  kind: TicketTypeKind;
  priceMinor: MoneyMinor;
  currency: 'BRL';
  quantity: number;
  soldCount: number;
  reservedCount: number;
  minPerOrder: number;
  maxPerOrder: number;
  salesStartsAt?: string;
  salesEndsAt?: string;
  status: TicketTypeStatus;
  visibility: 'public' | 'hidden' | 'restricted';
  requiresEligibilityProof?: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTicketTypeProjection {
  id: string;
  occurrenceId: string;
  name: string;
  description?: TranslatedTextView;
  kind: TicketTypeKind;
  priceMinor: MoneyMinor;
  /** Quem paga a taxa de serviço: com ela e a tabela de taxas, a tela mostra o preço completo (D57). */
  serviceFeeMode: ServiceFeeMode;
  currency: 'BRL';
  availableQuantity: number;
  minPerOrder: number;
  maxPerOrder: number;
  salesStartsAt?: string;
  salesEndsAt?: string;
  status: PublicTicketSaleStatus;
  requiresEligibilityProof?: boolean;
  sortOrder?: number;
}

/** Regras de venda gravadas na compra (D14): valem mesmo que o evento mude depois. */
export interface TicketOrderSalesPolicySnapshot {
  cancellationPolicy: EventCancellationPolicy;
  serviceFeeMode: ServiceFeeMode;
  allowTicketTransfer: boolean;
}

export interface TicketOrder {
  id: string;
  /** Número da compra (§9.6), o único mostrado às pessoas. */
  code: string;
  ticketCount: number;
  buyerId: string;
  eventListingId: string;
  occurrenceId: string;
  status: TicketOrderStatus;
  currency: 'BRL';
  subtotalMinor: MoneyMinor;
  discountMinor: MoneyMinor;
  platformFeeMinor: MoneyMinor;
  paymentFeeMinor: MoneyMinor;
  /** Taxa de serviço paga pelo comprador; ela e a de transação só voltam no arrependimento (D14, D57). */
  serviceFeeMinor: MoneyMinor;
  totalMinor: MoneyMinor;
  paymentId?: string;
  paymentIntentId?: string;
  paymentChargeId?: string;
  paymentTransferId?: string;
  promoCodeId?: string;
  /** Só para o admin: o parceiro não recebe os dados pessoais do comprador (§7.9). */
  buyerSnapshot?: { name: string };
  eventSnapshot?: {
    title: string;
    startsAt: string;
    endsAt: string;
    locationName?: string;
    /** Fuso e cidade do evento na compra (D28). */
    timeZone?: string;
    city?: string;
  };
  salesPolicySnapshot: TicketOrderSalesPolicySnapshot;
  paidAt?: string;
  rescheduledAt?: string;
  expiresAt?: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketOrderItem {
  id: string;
  orderId: string;
  ticketTypeId: string;
  quantity: number;
  unitPriceMinor: MoneyMinor;
  discountMinor: MoneyMinor;
  allocatedPlatformFeeMinor: MoneyMinor;
  allocatedPaymentFeeMinor: MoneyMinor;
  allocatedServiceFeeMinor: MoneyMinor;
  totalMinor: MoneyMinor;
  ticketTypeSnapshot: {
    name: string;
    kind: TicketTypeKind;
    unitPriceMinor: MoneyMinor;
    salesStartsAt?: string;
    salesEndsAt?: string;
  };
}

export interface Ticket {
  id: string;
  orderId: string;
  /** Número da compra e posição nela (`UG-7K4M-9XWR-2`), AGENTS.md §9.6. */
  purchaseCode: string;
  position: number;
  /** Quantos ingressos a compra tem ("Ingresso 2 de 3"). */
  purchaseSize: number;
  /** Até quando dá para transferir ou devolver (D54); vem na carteira. */
  transferUntil?: string | null;
  eventListingId: string;
  occurrenceId: string;
  ticketTypeId: string;
  ownerUserId: string;
  holderName: string;
  qrTokenHash: string;
  qrVersion: number;
  /** O titular já usou "Problema com o QR Code?" (só uma vez por ingresso, D21). */
  qrSwappedAt?: string;
  /** Recebido por transferência: de quem veio. Só pode voltar para essa pessoa (D21). */
  receivedFrom?: { username: string | null; displayName: string | null };
  /** Link de transferência pendente: até quando vale (D21). */
  transferLinkExpiresAt?: string;
  /** Cortesia do organizador (D27): nominal, sem transferência nem reembolso. */
  courtesyId?: string;
  status: TicketStatus;
  ticketTypeSnapshot?: {
    name: string;
    kind: TicketTypeKind;
    unitPriceMinor: MoneyMinor;
    /** O que o lote oferecia na compra (D57). */
    description?: TranslatedTextView;
  };
  eventSnapshot?: {
    title: string;
    startsAt: string;
    endsAt: string;
    locationName?: string;
    /** Fuso e cidade do evento na compra (D28). */
    timeZone?: string;
    city?: string;
  };
  issuedAt: string;
  checkedInAt?: string;
  checkedInBy?: string;
  transferredFromTicketId?: string;
  transferredToTicketId?: string;
}

export interface EventCheckIn {
  id: string;
  ticketId: string;
  /** Número do ingresso (§9.6). */
  ticketCode: string;
  occurrenceId: string;
  eventListingId: string;
  checkedInBy: string;
  checkedInAt: string;
  method: 'qr' | 'manual' | 'offline_sync';
  source?: 'online' | 'offline';
  offlineSessionId?: string;
  stationId?: string;
  clientEventId?: string;
  syncedAt?: string;
}

/** Entrada na portaria para o dono do evento (A2): nome público, lote e horário. */
export interface SessionEntry {
  id: string;
  name: string | null;
  ticketType: string | null;
  courtesy: boolean;
  at: string;
  source: 'online' | 'offline';
  /** QR lido ou código digitado; `null` quando a entrada não registrou. */
  method: 'qr' | 'code' | null;
  /** Quem liberou a entrada (C1): o dono ou o @ de alguém da equipe da portaria. */
  releasedByOwner: boolean;
  releasedByUsername: string | null;
}

export interface Refund {
  id: string;
  orderId: string;
  ticketId?: string;
  eventListingId: string;
  occurrenceId: string;
  amountMinor: MoneyMinor;
  reason: string;
  status: RefundStatus;
  requestedBy: string;
  providerRefundId?: string | null;
  idempotencyKey: string;
  createdAt: string;
  processedAt?: string;
}

export interface EventSalesAnalytics {
  grossSalesMinor: MoneyMinor;
  discountsMinor: MoneyMinor;
  /** Taxa de serviço que saiu do valor do parceiro; 0 quando é o comprador quem paga (D57). */
  platformFeesMinor: MoneyMinor;
  refundsMinor: MoneyMinor;
  netSalesMinor: MoneyMinor;
  ticketsIssued: number;
  ticketsCheckedIn: number;
  ticketsRefunded: number;
}

/** QR assinado do ingresso e código de 8 caracteres, que só aparece no dia da sessão (D20). */
/** Link de transferência criado agora; o código só existe nesta resposta (D21). */
export interface TicketTransferLinkCreated {
  linkId: string;
  token: string;
  expiresAt: string;
}

/** O que o link entrega, mostrado a quem recebeu antes de aceitar. */
export interface TicketTransferLinkPreview {
  eventTitle: string | null;
  startsAt: string | null;
  timeZone?: string;
  city?: string;
  ticketType: string | null;
  from: { username: string | null; displayName: string | null };
  expiresAt: string;
}

export interface TicketQrPass {
  ticketId: string;
  token: string;
  expiresAt: string;
  code: string | null;
  codeVisibleFrom: string | null;
}

export interface OfflineCheckInSessionResponse {
  session: {
    id: string;
    partnerId: string;
    eventListingId: string;
    occurrenceId: string;
    stationId: string;
    issuedAt: string;
    expiresAt: string;
    manifestHash: string;
    status: 'active' | 'expired' | 'revoked';
    keyId: string;
  };
  manifest: {
    sessionId: string;
    occurrenceId: string;
    expiresAt: string;
    /** Chave atual e, na rotação, a anterior: o aparelho confere o QR sem internet. */
    keys: Array<{ kid: string; publicKeyJwk: JsonWebKey }>;
    tickets: Array<{ ticketIdHash: string; qrVersion: number }>;
  };
}

/** Mudanças da lista sem internet desde a última atualização (D21). */
export interface OfflineCheckInChanges {
  serverTime: string;
  hasMore: boolean;
  tickets: Array<{ ticketIdHash: string; qrVersion: number; usable: boolean }>;
}

export interface OfflineCheckInSyncResult {
  clientEventId: string;
  ticketId: string;
  status: 'synced' | 'conflict_already_checked_in' | 'rejected_invalid_ticket';
  reason?: string;
}

/** Resposta da portaria ao liberar um ingresso: só o que a tela mostra (§7.9 regra 4). */
export interface GateCheckInResult {
  ticket: {
    id: string;
    status: string;
    holderName: string;
    courtesyId: string | null;
    ticketTypeSnapshot: { name: string } | null;
    checkedInAt: string | null;
  };
  checkIn: {
    id: string;
    ticketId: string;
    occurrenceId: string;
    source: 'online' | 'offline';
    checkedInAt: string;
  };
}
