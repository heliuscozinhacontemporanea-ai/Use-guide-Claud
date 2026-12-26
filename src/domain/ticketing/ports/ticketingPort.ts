import type { PurchasePaymentStatus } from '../../../shared/hooks/usePaymentOutcome';
import type { PurchaseQuote } from '../../../shared/hooks/usePromoCode';
import type { Locale } from '../../../shared/i18n/locale';
import type { WrittenTextPayload } from '../../../shared/utils/localizedText';
import type {
  PayPurchaseInput,
  PayPurchaseResult,
  PurchaseCheckout,
} from '../../../shared/utils/purchaseCheckout';
import type {
  EventCheckIn,
  EventSalesAnalytics,
  GateCheckInResult,
  OfflineCheckInChanges,
  OfflineCheckInSessionResponse,
  OfflineCheckInSyncResult,
  PublicTicketTypeProjection,
  Refund,
  SessionEntry,
  Ticket,
  TicketOrder,
  TicketOrderItem,
  TicketQrPass,
  TicketTransferLinkCreated,
  TicketTransferLinkPreview,
  TicketType,
} from '../types/ticketing';

export interface CreateOrderResult {
  order: TicketOrder;
  items: TicketOrderItem[];
  issuedTickets: Array<{ ticket: Ticket; rawQrToken?: string }>;
  isIdempotentReplay: boolean;
  serverNow: string;
}

export interface CreateOrderPaymentIntentResult {
  paymentIntentId: string;
  status: string;
  transactionId: string;
  orderStatus: TicketOrder['status'];
  /** `null` quando o pedido já não tem o que pagar. */
  checkout: PurchaseCheckout | null;
}

export interface TicketOrderQuoteInput {
  occurrenceId: string;
  items: Array<{ ticketTypeId: string; quantity: number }>;
  promoCode?: string;
}

export interface TicketingPort {
  listPublicTicketTypes(occurrenceId: string): Promise<PublicTicketTypeProjection[]>;
  listManagementTicketTypes(occurrenceId: string): Promise<TicketType[]>;
  createTicketType(input: {
    occurrenceId: string;
    name: string;
    description?: WrittenTextPayload;
    kind: TicketType['kind'];
    priceMinor: number;
    quantity: number;
    minPerOrder?: number;
    maxPerOrder?: number;
    salesStartsAt?: string;
    salesEndsAt?: string;
    visibility?: 'public' | 'hidden' | 'restricted';
    requiresEligibilityProof?: boolean;
    sortOrder?: number;
  }): Promise<TicketType>;
  updateTicketType(
    ticketTypeId: string,
    patch: Partial<
      Pick<
        TicketType,
        | 'name'
        | 'priceMinor'
        | 'quantity'
        | 'minPerOrder'
        | 'maxPerOrder'
        | 'status'
        | 'visibility'
        | 'requiresEligibilityProof'
        | 'sortOrder'
      >
    > & {
      /** Texto vazio tira a descrição. */
      description?: WrittenTextPayload;
      /** `null` tira a data de início ou de fim das vendas. */
      salesStartsAt?: string | null;
      salesEndsAt?: string | null;
    }
  ): Promise<TicketType>;
  deleteOrArchiveTicketType(ticketTypeId: string): Promise<{ mode: 'deleted' | 'archived' }>;
  /** Preço da escolha com o cupom conferido, antes de reservar (D56). */
  quoteOrder(input: TicketOrderQuoteInput): Promise<PurchaseQuote>;
  createOrder(input: {
    occurrenceId: string;
    items: Array<{
      ticketTypeId: string;
      quantity: number;
      holders?: Array<{ name: string }>;
    }>;
    buyer: { name: string };
    promoCode?: string;
    /** `d` do link do divulgador (D27); o servidor decide se vale. */
    promoterCode?: string;
    idempotencyKey: string;
    acceptedTermsVersion: string;
    /** Idioma da tela, para os e-mails da compra. */
    locale: Locale;
  }): Promise<CreateOrderResult>;
  createOrderPaymentIntent(orderId: string): Promise<CreateOrderPaymentIntentResult>;
  /** Cobra pela forma escolhida, com a conta refeita no servidor (D57). */
  payOrder(orderId: string, input: PayPurchaseInput): Promise<PayPurchaseResult>;
  getOrderPaymentStatus(orderId: string): Promise<PurchasePaymentStatus>;
  confirmOrderPaymentReturn(
    orderId: string,
    input: { paymentIntentId: string }
  ): Promise<{ orderStatus: TicketOrder['status']; paymentStatus: string }>;
  expireOrder(orderId: string): Promise<{ orderId: string; expired: boolean }>;
  listUserOrders(): Promise<TicketOrder[]>;
  /** Lotes e quantidades de um pedido próprio. */
  getOrderItems(orderId: string): Promise<TicketOrderItem[]>;
  listUserTickets(): Promise<Ticket[]>;
  getTicketQrToken(ticketId: string): Promise<TicketQrPass>;
  /** Troca única do QR pelo titular (D21). */
  swapTicketQr(ticketId: string): Promise<TicketQrPass>;
  listOfflineCheckInChanges(sessionId: string, since: string): Promise<OfflineCheckInChanges>;
  requestRefund(
    orderId: string,
    input: { ticketId?: string; reason: string; idempotencyKey: string }
  ): Promise<Refund>;
  /** Transfere para a conta dona do @ (D21); erro vira `Error(code)`. */
  transferTicket(
    ticketId: string,
    username: string
  ): Promise<{ ticketId: string; recipient: { username: string; displayName: string | null } }>;
  /** Devolve o ingresso recebido para quem comprou (D21). */
  returnTicketToBuyer(ticketId: string): Promise<{ ticketId: string }>;
  /** Link para quem ainda não tem conta (D21): 30 min, uso único. */
  createTransferLink(ticketId: string): Promise<TicketTransferLinkCreated>;
  cancelTransferLink(ticketId: string): Promise<void>;
  previewTransferLink(linkId: string, token: string): Promise<TicketTransferLinkPreview>;
  acceptTransferLink(linkId: string, token: string): Promise<{ ticketId: string }>;
  checkInTicket(input: {
    occurrenceId: string;
    ticketId?: string;
    qrToken?: string;
    /** Código de 8 caracteres do ingresso, quando o QR não lê (D20). */
    code?: string;
  }): Promise<GateCheckInResult>;
  createOfflineCheckInSession(input: {
    occurrenceId: string;
    stationId: string;
    ttlHours?: number;
  }): Promise<OfflineCheckInSessionResponse>;
  syncOfflineCheckIns(input: {
    occurrenceId: string;
    sessionId: string;
    stationId: string;
    items: Array<{
      clientEventId: string;
      ticketId: string;
      qrToken: string;
      qrVersion: number;
      checkedInAt: string;
    }>;
  }): Promise<{ results: OfflineCheckInSyncResult[] }>;
  getEventSalesAnalytics(
    eventListingId: string,
    occurrenceId?: string,
    asAdmin?: boolean
  ): Promise<EventSalesAnalytics>;
  listEventOrders(eventListingId: string, asAdmin?: boolean): Promise<TicketOrder[]>;
  listEventCheckIns(eventListingId: string, asAdmin?: boolean): Promise<EventCheckIn[]>;
  /** Quem entrou na sessão e quando, do mais recente ao mais antigo (A2). */
  listSessionEntries(eventListingId: string, occurrenceId: string): Promise<SessionEntry[]>;
  listEventRefunds(eventListingId: string, asAdmin?: boolean): Promise<Refund[]>;
}
