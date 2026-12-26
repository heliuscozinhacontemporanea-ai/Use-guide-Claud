import type { TermsAcceptance } from '../../../shared/kernel/legalTerms';
import type { Locale } from '../../../shared/kernel/locale';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import type { TranslationResult } from '../../translation';
import type {
  TicketTransferLink,
  EventCheckIn,
  EventWaitlistEntry,
  InventoryReservation,
  OfflineCheckInEvent,
  OfflineCheckInSession,
  OfflineCheckInSyncResultItem,
  Refund,
  RefundStatus,
  RefundStatusOptions,
  Ticket,
  TicketOrder,
  TicketOrderItem,
  TicketOrderSalesPolicySnapshot,
  TicketOrderStatus,
  TicketStatus,
  TicketTransfer,
  TicketType,
} from '../types/ticketingTypes';

export interface ReserveOrderTransactionInput {
  occurrenceId: string;
  occurrenceCapacity: number;
  eventListingId: string;
  buyerId: string;
  idempotencyKey: string;
  currency: 'BRL';
  subtotalMinor: number;
  discountMinor: number;
  platformFeeMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
  promoCodeId?: string;
  /** Uso do cupom guardado para este pedido (domínio promotions). */
  promoRedemptionId?: string;
  promoterId?: string;
  buyerSnapshot: { name: string };
  eventSnapshot: {
    title: string;
    startsAt: string;
    endsAt: string;
    locationName?: string;
  };
  salesPolicySnapshot: TicketOrderSalesPolicySnapshot;
  termsAcceptance: TermsAcceptance;
  locale: Locale;
  expiresAt: string;
  items: Array<{
    ticketTypeId: string;
    quantity: number;
    unitPriceMinor: number;
    discountMinor: number;
    allocatedPlatformFeeMinor: number;
    allocatedServiceFeeMinor: number;
    totalMinor: number;
    ticketTypeSnapshot: TicketOrderItem['ticketTypeSnapshot'];
    holders: Array<{
      name: string;
      qrTokenHash: string;
      rawQrToken: string;
    }>;
  }>;
  issueImmediately: boolean;
}

export interface ReserveOrderTransactionResult {
  order: TicketOrder;
  items: TicketOrderItem[];
  reservations: InventoryReservation[];
  issuedTickets: Array<{ ticket: Ticket; rawQrToken?: string }>;
  isIdempotentReplay: boolean;
}

export interface ConfirmOrderPaymentInput {
  orderId: string;
  paymentId?: string;
  paymentIntentId?: string;
  /** Valor recebido; o que passa do total do pedido é a taxa de transação (D57). Ausente no grátis. */
  amountMinor?: number;
  paymentMethod?: PurchasePaymentMethod;
  /** Lugares da data, para o pagamento que chega depois do prazo; `null` = a data não aceita mais venda. */
  occurrenceCapacity: number | null;
  ticketsToIssue: Array<{
    orderItemId: string;
    ticketTypeId: string;
    holderName: string;
    qrTokenHash: string;
    ticketTypeSnapshot: NonNullable<Ticket['ticketTypeSnapshot']>;
  }>;
}

export interface TicketingPort {
  createTicketType(
    input: Omit<TicketType, 'id' | 'soldCount' | 'reservedCount' | 'createdAt' | 'updatedAt'>
  ): Promise<TicketType>;
  getTicketTypeById(id: string): Promise<TicketType | null>;
  listTicketTypesByOccurrenceId(occurrenceId: string): Promise<TicketType[]>;
  updateTicketType(id: string, patch: Partial<TicketType>): Promise<TicketType>;
  deleteTicketType(id: string): Promise<void>;
  /** Lotes com a descrição esperando tradução, os mais antigos primeiro. */
  listTicketTypesToTranslate(nowIso: string, limit: number): Promise<TicketType[]>;
  settleTicketTypeTranslation(id: string, result: TranslationResult): Promise<void>;

  reserveInventoryAndCreateOrderAtomic(
    input: ReserveOrderTransactionInput
  ): Promise<ReserveOrderTransactionResult>;

  /**
   * Só o pedido aberto, ou o expirado que ainda tem lugar, vira pago; os outros → LATE_PAYMENT_REJECTED
   * (D52). O que já foi pago um dia, mesmo reembolsado, volta com `alreadyPaid`.
   */
  confirmOrderPaymentAndIssueTicketsAtomic(params: ConfirmOrderPaymentInput): Promise<{
    order: TicketOrder;
    tickets: Ticket[];
    alreadyPaid: boolean;
  }>;
  /** Pagamento criado para o pedido: é o único que o confirma. Não muda o status. */
  setOrderPaymentIntent(orderId: string, paymentIntentId: string): Promise<void>;

  expireOrderAndReleaseInventoryAtomic(orderId: string): Promise<{
    order: TicketOrder | null;
    releasedQuantity: number;
    alreadyReleased: boolean;
  }>;

  getOrderById(orderId: string): Promise<TicketOrder | null>;
  getOrderByIdempotencyKey(buyerId: string, idempotencyKey: string): Promise<TicketOrder | null>;
  listOrderItemsByOrderId(orderId: string): Promise<TicketOrderItem[]>;
  listOrdersByBuyerId(buyerId: string): Promise<TicketOrder[]>;
  listOrdersByOccurrenceId(occurrenceId: string): Promise<TicketOrder[]>;
  listOrdersByEventListingId(eventListingId: string): Promise<TicketOrder[]>;
  listExpiredPendingOrders(nowIso: string): Promise<TicketOrder[]>;
  /** Muda o status numa transação; mudança não permitida (ex.: recusa depois de pago) devolve o atual. */
  transitionOrderStatus(orderId: string, status: TicketOrderStatus): Promise<TicketOrder>;
  /** Contestação aberta: trava o pedido e os ingressos ainda não usados na mesma transação. */
  markOrderDisputed(orderId: string): Promise<TicketOrder>;
  /** Contestação ganha: pedido e ingressos voltam ao que eram. Pedido sem contestação volta como está. */
  restoreDisputedOrder(orderId: string): Promise<TicketOrder>;
  /** Contestação perdida: o banco já devolveu tudo, e o pedido e os ingressos não usados terminam. */
  endDisputedOrder(orderId: string): Promise<TicketOrder>;

  getTicketById(ticketId: string): Promise<Ticket | null>;
  getTicketByQrTokenHash(qrTokenHash: string): Promise<Ticket | null>;
  listTicketsByOrderId(orderId: string): Promise<Ticket[]>;
  listTicketsByOwnerUserId(ownerUserId: string): Promise<Ticket[]>;
  listTicketsByOccurrenceId(occurrenceId: string): Promise<Ticket[]>;
  /** Ingressos da sessão alterados depois de `sinceIso` (lista sem internet, D21). */
  listTicketsChangedSince(occurrenceId: string, sinceIso: string, limit: number): Promise<Ticket[]>;
  /**
   * Ingressos num estado cujo evento começa (`startsAt`) ou termina (`endsAt`) em [fromIso, toIso):
   * lembretes e convite para avaliar (D25).
   */
  listTicketsByEventTime(query: {
    status: TicketStatus;
    field: 'startsAt' | 'endsAt';
    fromIso: string;
    toIso: string;
    limit: number;
  }): Promise<Ticket[]>;
  /**
   * Troca única do QR pelo titular (D21): nova versão em transação. Lança FORBIDDEN para quem não é
   * o titular e UNPROCESSABLE_ENTITY se o ingresso não está emitido ou já teve o QR trocado.
   */
  swapTicketQr(ticketId: string, ownerUid: string, nowIso: string): Promise<Ticket>;
  /** Grava o link e cancela outro pendente do mesmo ingresso, em transação (D21). */
  createTransferLink(link: Omit<TicketTransferLink, 'id'>): Promise<TicketTransferLink>;
  getTransferLink(linkId: string): Promise<TicketTransferLink | null>;
  /** Marca como aceito se ainda pendente e dentro da validade; senão lança TRANSFER_LINK_*. */
  claimTransferLink(
    linkId: string,
    acceptorUid: string,
    nowIso: string
  ): Promise<TicketTransferLink>;
  /** A transferência falhou depois do aceite: o link volta a valer até expirar. */
  releaseTransferLink(linkId: string): Promise<void>;
  cancelTransferLinksForTicket(ticketId: string, ownerUid: string): Promise<void>;
  listTicketsByEventListingId(eventListingId: string): Promise<Ticket[]>;
  updateTicketStatus(
    ticketId: string,
    status: TicketStatus,
    extra?: Partial<Ticket>
  ): Promise<Ticket>;

  checkInTicketAtomic(params: {
    ticketId: string;
    occurrenceId: string;
    checkedInBy: string;
    source?: 'online' | 'offline';
    method?: 'qr' | 'code';
    offlineSessionId?: string;
    stationId?: string;
    clientEventId?: string;
  }): Promise<{ ticket: Ticket; checkIn: EventCheckIn }>;
  listCheckInsByOccurrenceId(occurrenceId: string): Promise<EventCheckIn[]>;
  /** Exclusão de conta (§7.5): tira nome e e-mail de pedidos, ingressos e transferências e apaga a lista de espera. */
  anonymizeUser(uid: string): Promise<{
    orders: number;
    tickets: number;
    transfers: number;
    waitlist: number;
  }>;
  /** Códigos errados na sessão desde `sinceIso`; com `actorUid`, só os dessa pessoa da equipe. */
  countCheckInCodeFailures(
    occurrenceId: string,
    sinceIso: string,
    actorUid?: string
  ): Promise<number>;
  addCheckInCodeFailure(occurrenceId: string, actorUid: string, atIso: string): Promise<void>;
  listCheckInsByEventListingId(eventListingId: string): Promise<EventCheckIn[]>;

  createOfflineCheckInSession(
    session: Omit<OfflineCheckInSession, 'id'>
  ): Promise<OfflineCheckInSession>;
  getOfflineCheckInSessionById(sessionId: string): Promise<OfflineCheckInSession | null>;
  syncOfflineCheckInsAtomic(params: {
    session: OfflineCheckInSession;
    checkedInBy: string;
    events: OfflineCheckInEvent[];
  }): Promise<OfflineCheckInSyncResultItem[]>;

  createRefundAtomic(params: {
    orderId: string;
    ticketId?: string;
    amountMinor: number;
    buyerFeesMinor: number;
    requestedBy: Refund['requestedBy'];
    reason: string;
    idempotencyKey: string;
  }): Promise<{ refund: Refund; isReplay: boolean }>;
  updateRefundStatus(
    refundId: string,
    status: RefundStatus,
    providerRefundId?: string | null,
    options?: RefundStatusOptions
  ): Promise<Refund>;
  getRefundById(refundId: string): Promise<Refund | null>;
  listRefundsByOrderId(orderId: string): Promise<Refund[]>;
  listRefundsByEventListingId(eventListingId: string): Promise<Refund[]>;

  transferTicketAtomic(params: {
    ticketId: string;
    fromUserId: string;
    toUserId?: string;
    recipientName?: string;
    newQrTokenHash: string;
    receivedFrom?: Ticket['receivedFrom'];
  }): Promise<{
    oldTicket: Ticket;
    newTicket: Ticket;
    transfer: TicketTransfer;
  }>;

  moveOrdersAndTicketsToOccurrenceAtomic(params: {
    fromOccurrenceId: string;
    toOccurrenceId: string;
    newStartsAt: string;
    newEndsAt: string;
  }): Promise<{ movedOrdersCount: number; movedTicketsCount: number }>;

  createWaitlistEntry(
    input: Omit<EventWaitlistEntry, 'id' | 'status' | 'createdAt'>
  ): Promise<EventWaitlistEntry>;
  listWaitlistByOccurrenceId(occurrenceId: string): Promise<EventWaitlistEntry[]>;
}
