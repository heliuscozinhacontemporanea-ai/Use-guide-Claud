import type { EventCancellationPolicy } from '../../../shared/kernel/cancellationPolicy';
import type { TermsAcceptance } from '../../../shared/kernel/legalTerms';
import type { Locale } from '../../../shared/kernel/locale';
import type { ServiceFeeMode } from '../../../shared/kernel/platformFees';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import type { TranslatedText, TranslationQueueState } from '../../translation';

export type MoneyMinor = number;

export const CHECKOUT_RESERVATION_MINUTES = 10;

export function assertMoneyMinor(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('Valor monetário inválido.');
  }
}

export type TicketTypeKind = 'paid' | 'free' | 'courtesy' | 'half_entry';

export type TicketTypeStatus = 'draft' | 'on_sale' | 'paused' | 'sold_out' | 'ended' | 'archived';

export interface TicketType extends TranslationQueueState {
  id: string;
  occurrenceId: string;
  eventListingId?: string;
  name: string;
  /** O que o lote oferece, traduzido pelo app (D57). */
  description?: TranslatedText;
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

export type PublicTicketSaleStatus = 'not_started' | 'on_sale' | 'closed' | 'sold_out';

export interface PublicTicketTypeProjection {
  id: string;
  occurrenceId: string;
  name: string;
  description?: TranslatedText;
  kind: 'paid' | 'free';
  priceMinor: MoneyMinor;
  /** Quem paga a taxa de serviço: o app soma as taxas ao preço do lote (D57). */
  serviceFeeMode: ServiceFeeMode;
  currency: 'BRL';
  availableQuantity: number;
  minPerOrder: number;
  maxPerOrder: number;
  salesStartsAt?: string;
  salesEndsAt?: string;
  requiresEligibilityProof?: boolean;
  sortOrder: number;
  status: 'not_started' | 'on_sale' | 'sold_out' | 'ended';
  saleStatus: PublicTicketSaleStatus;
}

export interface InventoryReservation {
  id: string;
  occurrenceId: string;
  ticketTypeId: string;
  orderId: string;
  quantity: number;
  status: 'active' | 'consumed' | 'released' | 'expired';
  expiresAt: string;
  createdAt: string;
  releasedAt?: string;
}

export type TicketOrderStatus =
  | 'pending_payment'
  | 'payment_processing'
  | 'paid'
  | 'payment_failed'
  | 'expired'
  | 'partially_refunded'
  | 'refunded'
  | 'canceled'
  | 'chargeback';

/** Regras de venda do evento gravadas na compra (D14): é o que vale para este pedido. */
export interface TicketOrderSalesPolicySnapshot {
  cancellationPolicy: EventCancellationPolicy;
  serviceFeeMode: ServiceFeeMode;
  allowTicketTransfer: boolean;
}

/** Situações de compra paga que uma contestação pode travar. */
export type DisputableOrderStatus = Extract<TicketOrderStatus, 'paid' | 'partially_refunded'>;

export interface TicketOrder {
  id: string;
  /** Número da compra mostrado às pessoas (§9.6); o `id` nunca aparece em tela. */
  code: string;
  /** Quantos ingressos foram comprados, mesmo que depois mudem de dono. */
  ticketCount: number;
  buyerId: string;
  eventListingId: string;
  occurrenceId: string;
  status: TicketOrderStatus;
  currency: 'BRL';
  subtotalMinor: MoneyMinor;
  discountMinor: MoneyMinor;
  /** Taxa de serviço absorvida pelo organizador (D57): sai do repasse. */
  platformFeeMinor: MoneyMinor;
  /** Taxa de transação da forma de pagar usada; zero até o pedido ser pago. */
  paymentFeeMinor: MoneyMinor;
  /** Taxa de serviço paga pelo comprador (D57); zero quando o organizador a absorve. */
  serviceFeeMinor: MoneyMinor;
  /** Até pagar, preço e taxa de serviço; depois, o valor recebido. */
  totalMinor: MoneyMinor;
  paymentId?: string;
  paymentIntentId?: string;
  /** Meio de pagamento (classe Interna, §7.6); dados do cartão ficam só no Stripe. */
  paymentMethod?: PurchasePaymentMethod;
  promoCodeId?: string;
  /** Uso do cupom guardado para o pedido; devolvido se o pedido expirar sem pagamento. */
  promoRedemptionId?: string;
  /** Divulgador do link usado na compra (D27), conferido no servidor. */
  promoterId?: string;
  buyerSnapshot: { name: string };
  eventSnapshot?: {
    title: string;
    startsAt: string;
    endsAt: string;
    locationName?: string;
    /** Fuso e cidade do evento na compra (D28): recibo, carteira e avisos na hora do lugar. */
    timeZone?: string;
    city?: string;
  };
  salesPolicySnapshot: TicketOrderSalesPolicySnapshot;
  /** Versão dos termos aceita na compra (D15). */
  termsAcceptance?: TermsAcceptance;
  /** Idioma da tela na compra: vale nos e-mails de quem não escolheu idioma (Interna). */
  locale: Locale;
  idempotencyKey: string;
  expiresAt?: string;
  createdAt: string;
  paidAt?: string;
  /** Situação antes da contestação, para voltar a ela se o banco decidir a favor (B136; Interna). */
  disputedFrom?: DisputableOrderStatus;
  /** Aviso da nova data: até 7 dias depois, o comprador cancela com reembolso integral (D16, 4A). */
  rescheduledAt?: string;
  canceledAt?: string;
  expiredAt?: string;
  updatedAt?: string;
}

export interface TicketOrderItem {
  id: string;
  orderId: string;
  ticketTypeId: string;
  quantity: number;
  unitPriceMinor: MoneyMinor;
  discountMinor: MoneyMinor;
  allocatedPlatformFeeMinor: MoneyMinor;
  allocatedServiceFeeMinor: MoneyMinor;
  totalMinor: MoneyMinor;
  ticketTypeSnapshot: {
    name: string;
    kind: TicketTypeKind;
    /** O que o lote oferecia na compra: vale este texto, mesmo que o lote mude depois (D57). */
    description?: TranslatedText;
  };
  /** Quem usa cada ingresso, digitado na compra; vai para o ingresso emitido. */
  holders: Array<{ name: string }>;
}

export type TicketStatus =
  | 'reserved'
  | 'issued'
  | 'checked_in'
  | 'transferred'
  /** Compra contestada no banco: não entra nem muda de dono até a decisão (§8.7). */
  | 'disputed'
  | 'refund_pending'
  | 'refunded'
  | 'canceled'
  | 'void'
  | 'expired';

export interface Ticket {
  id: string;
  orderId: string;
  /** Número da compra e posição nela (`UG-7K4M-9XWR-2`): não mudam na transferência (§9.6). */
  purchaseCode: string;
  position: number;
  /** Quantos ingressos a compra tem ("Ingresso 2 de 3"). */
  purchaseSize: number;
  eventListingId: string;
  occurrenceId: string;
  ticketTypeId: string;
  ownerUserId: string;
  holderName: string;
  qrTokenHash: string;
  qrVersion: number;
  status: TicketStatus;
  issuedAt: string;
  checkedInAt?: string;
  checkedInBy?: string;
  /** "Problema com o QR Code?": o titular trocou o QR, que só pode ser trocado uma vez (D21). */
  qrSwappedAt?: string;
  /** Ingresso recebido por transferência: de quem veio (@ e nome públicos). Só volta para quem comprou (D21). */
  receivedFrom?: { username: string | null; displayName: string | null };
  /** Link de transferência pendente (D21): até quando vale. */
  transferLinkExpiresAt?: string;
  /** Cortesia do organizador (D27): sem pedido, sem reembolso e sem transferência. */
  courtesyId?: string;
  /** Última mudança: a lista sem internet da portaria baixa só o que mudou (D21). */
  updatedAt?: string;
  transferredAt?: string;
  ticketTypeSnapshot?: {
    name: string;
    kind: TicketTypeKind;
    unitPriceMinor: MoneyMinor;
    effectivePaidMinor?: MoneyMinor;
    description?: TranslatedText;
  };
  eventSnapshot?: {
    title: string;
    startsAt: string;
    endsAt: string;
    locationName?: string;
    /** Fuso e cidade do evento na compra (D28): recibo, carteira e avisos na hora do lugar. */
    timeZone?: string;
    city?: string;
  };
}

export type RefundStatus = 'requested' | 'pending_provider' | 'approved' | 'failed' | 'rejected';

export interface RefundStatusOptions {
  /** Reembolso que falhou sem nada ter mudado: os ingressos voltam a valer. */
  returnTickets?: boolean;
}

export interface Refund {
  id: string;
  orderId: string;
  ticketId?: string;
  amountMinor: MoneyMinor;
  /** Parte do reembolso que é taxa de serviço e de transação; o resto sai do valor do proprietário. */
  buyerFeesMinor: MoneyMinor;
  requestedBy: 'buyer' | 'partner' | 'admin' | 'system';
  reason: string;
  status: RefundStatus;
  provider: 'stripe';
  providerRefundId?: string | null;
  idempotencyKey: string;
  createdAt: string;
  completedAt?: string;
}

/** Link de transferência para quem ainda não tem conta (D21): 30 min, uso único. */
export interface TicketTransferLink {
  id: string;
  ticketId: string;
  fromUserId: string;
  /** HMAC do código do link; o código em si nunca é gravado (§7.7). */
  tokenHash: string;
  status: 'pending' | 'accepted' | 'canceled';
  expiresAt: string;
  createdAt: string;
  receivedFrom: { username: string | null; displayName: string | null };
  acceptedBy?: string;
  acceptedAt?: string;
}

/** Ingresso na carteira: `transferUntil` é o prazo da transferência e da devolução (D54). */
export interface WalletTicket extends Ticket {
  transferUntil: string | null;
}

export interface TicketTransfer {
  id: string;
  ticketId: string;
  fromUserId: string;
  toUserId?: string;
  recipientName?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired' | 'completed';
  expiresAt: string;
  createdAt: string;
  completedAt?: string;
}

export interface EventWaitlistEntry {
  id: string;
  occurrenceId: string;
  userId: string;
  ticketTypeId?: string;
  quantity: number;
  status: 'waiting' | 'offered' | 'accepted' | 'expired' | 'canceled';
  offeredUntil?: string;
  createdAt: string;
}

export interface EventCheckIn {
  id: string;
  ticketId: string;
  /** Número do ingresso (AGENTS.md §9.6). */
  ticketCode: string;
  occurrenceId: string;
  checkedInBy: string;
  source: 'online' | 'offline';
  /** Como a entrada foi conferida: leitura do QR ou código digitado (tela Entradas). */
  method?: 'qr' | 'code';
  offlineSessionId?: string;
  stationId?: string;
  clientEventId?: string;
  checkedInAt: string;
  syncedAt?: string;
}

export interface OfflineCheckInSession {
  id: string;
  partnerId: string;
  occurrenceId: string;
  eventListingId: string;
  stationId: string;
  issuedAt: string;
  expiresAt: string;
  manifestHash: string;
  status: 'active' | 'expired' | 'revoked';
  keyId: string;
}

export interface OfflineCheckInManifest {
  version: 1;
  sessionId: string;
  occurrenceId: string;
  eventListingId: string;
  stationId: string;
  issuedAt: string;
  expiresAt: string;
  keyId: string;
  /** Chave atual e, na rotação, a anterior: o aparelho confere o QR sem internet. */
  keys: Array<{ kid: string; publicKeyJwk: JsonWebKey }>;
  tickets: Array<{
    ticketIdHash: string;
    qrVersion: number;
  }>;
}

export interface OfflineCheckInEvent {
  clientEventId: string;
  sessionId: string;
  ticketId: string;
  ticketIdHash: string;
  occurrenceId: string;
  qrVersion: number;
  scannedAt: string;
}

export interface OfflineCheckInSyncResultItem {
  clientEventId: string;
  status: 'accepted' | 'already_checked_in' | 'invalid' | 'expired' | 'wrong_occurrence';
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
  checkInRate: number;
  byTicketType: Array<{
    ticketTypeId: string;
    name?: string;
    sold: number;
    grossMinor: MoneyMinor;
  }>;
}

export interface VerifiedAttendanceForReview {
  eligible: boolean;
  reason?: string;
  ticketId: string;
  occurrenceId: string;
  eventListingId: string;
  ownerUserId: string;
  eventOwnerId: string;
  eventPartnerId?: string;
  eventTitle: string;
}

/** Pedido que ainda pode ser pago e segura os ingressos, inclusive depois de uma recusa do banco (D52). */
export const OPEN_ORDER_STATUSES = [
  'pending_payment',
  'payment_processing',
  'payment_failed',
] as const satisfies readonly TicketOrderStatus[];

export function isOpenOrderStatus(status: TicketOrderStatus): boolean {
  return (OPEN_ORDER_STATUSES as readonly TicketOrderStatus[]).includes(status);
}

export function canTransitionOrderStatus(from: TicketOrderStatus, to: TicketOrderStatus): boolean {
  if (from === to) return true;
  const allowed: Record<TicketOrderStatus, TicketOrderStatus[]> = {
    pending_payment: ['payment_processing', 'paid', 'payment_failed', 'expired', 'canceled'],
    payment_processing: ['paid', 'payment_failed', 'expired', 'canceled'],
    payment_failed: ['pending_payment', 'payment_processing', 'paid', 'expired', 'canceled'],
    paid: ['partially_refunded', 'refunded', 'chargeback', 'canceled'],
    partially_refunded: ['refunded', 'chargeback'],
    refunded: [],
    expired: [],
    canceled: [],
    chargeback: ['paid', 'partially_refunded', 'refunded'],
  };
  return allowed[from]?.includes(to) ?? false;
}

export function canTransitionTicketStatus(from: TicketStatus, to: TicketStatus): boolean {
  if (from === to) return true;
  const allowed: Record<TicketStatus, TicketStatus[]> = {
    reserved: ['issued', 'canceled', 'expired', 'void'],
    issued: [
      'checked_in',
      'transferred',
      'disputed',
      'refund_pending',
      'refunded',
      'canceled',
      'void',
    ],
    disputed: ['issued', 'refunded'],
    refund_pending: ['refunded', 'issued', 'canceled'],
    checked_in: ['void'],
    transferred: ['void'],
    refunded: [],
    canceled: [],
    void: [],
    expired: [],
  };
  return allowed[from]?.includes(to) ?? false;
}

export function deriveTicketTypeSaleStatus(params: {
  ticketType: TicketType;
  occurrenceCapacity: number;
  occurrenceCommittedCount: number;
  nowMs?: number;
}): {
  saleStatus: PublicTicketSaleStatus;
  status: 'not_started' | 'on_sale' | 'sold_out' | 'ended';
  availableQuantity: number;
} {
  const now = params.nowMs ?? Date.now();
  const { ticketType, occurrenceCapacity, occurrenceCommittedCount } = params;

  const ticketTypeRemaining = Math.max(
    0,
    ticketType.quantity - (ticketType.soldCount + ticketType.reservedCount)
  );
  const occurrenceRemaining = Math.max(0, occurrenceCapacity - occurrenceCommittedCount);
  const availableQuantity = Math.min(ticketTypeRemaining, occurrenceRemaining);

  if (
    ticketType.status === 'paused' ||
    ticketType.status === 'ended' ||
    ticketType.status === 'archived' ||
    ticketType.status === 'draft'
  ) {
    return {
      saleStatus: 'closed',
      status: 'ended',
      availableQuantity: 0,
    };
  }

  if (ticketType.salesStartsAt) {
    const startMs = new Date(ticketType.salesStartsAt).getTime();
    if (Number.isFinite(startMs) && now < startMs) {
      return {
        saleStatus: 'not_started',
        status: 'not_started',
        availableQuantity,
      };
    }
  }

  if (ticketType.salesEndsAt) {
    const endMs = new Date(ticketType.salesEndsAt).getTime();
    if (Number.isFinite(endMs) && now >= endMs) {
      return {
        saleStatus: 'closed',
        status: 'ended',
        availableQuantity: 0,
      };
    }
  }

  if (availableQuantity <= 0 || ticketType.status === 'sold_out') {
    return {
      saleStatus: 'sold_out',
      status: 'sold_out',
      availableQuantity: 0,
    };
  }

  return {
    saleStatus: 'on_sale',
    status: 'on_sale',
    availableQuantity,
  };
}
