/**
 * Recusas que a pessoa precisa entender têm código próprio: a tela traduz por ele
 * (`errors.ticketing.<CODE>`, AGENTS.md §12.5). Os genéricos ficam para acesso, dado inexistente e
 * entrada inválida, que os controllers podem esconder como 404 (§7.10, A01).
 */
export type TicketingErrorCode =
  | 'INVALID_ARGUMENT'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'UNPROCESSABLE_ENTITY'
  | 'SERVICE_UNAVAILABLE'
  | 'EMAIL_NOT_VERIFIED'
  // Compra
  | 'TERMS_NOT_ACCEPTED'
  | 'PAYMENT_ALREADY_STARTED'
  | 'EVENT_DATE_NOT_ON_SALE'
  | 'SALES_NOT_STARTED'
  | 'SALES_ENDED'
  | 'LOT_NOT_FOUND'
  | 'LOT_NOT_ON_SALE'
  | 'LOT_SOLD_OUT'
  | 'LOT_QUANTITY_OUT_OF_RANGE'
  | 'NOT_ENOUGH_TICKETS'
  | 'TICKET_LIMIT_REACHED'
  | 'ORDER_EXPIRED'
  | 'ORDER_CANCELED'
  | 'LATE_PAYMENT_REJECTED'
  | 'PAYMENT_MISMATCH'
  | 'ORGANIZER_NOT_SELLING'
  | 'ORGANIZER_NOT_VERIFIED'
  // Lotes
  | 'USE_GUIDE_EVENT_NOT_SOLD'
  | 'LOT_ABOVE_CAPACITY'
  | 'LOT_BELOW_SOLD'
  | 'LOT_PRICE_LOCKED'
  | 'LOT_SALES_PERIOD_INVALID'
  | 'ABSORB_PRICE_TOO_LOW'
  | 'CONTACT_IN_TEXT'
  // Entrada
  | 'TICKET_NOT_FOUND'
  | 'TICKET_WRONG_DATE'
  | 'TICKET_ALREADY_CHECKED_IN'
  | 'TICKET_NOT_VALID'
  | 'TICKET_DISPUTED'
  | 'QR_INVALID'
  | 'QR_REPLACED'
  | 'CHECK_IN_CODE_WRONG'
  | 'CHECK_IN_CODE_CLOSED'
  | 'CHECK_IN_CODE_LOCKED'
  // Lista sem internet
  | 'OFFLINE_LIST_SALES_OPEN'
  | 'OFFLINE_LIST_TOO_EARLY'
  | 'OFFLINE_LIST_ENDED'
  | 'OFFLINE_LIST_NOT_FOUND'
  | 'OFFLINE_LIST_INACTIVE'
  // Carteira
  | 'TICKET_QR_UNAVAILABLE'
  | 'QR_ALREADY_SWAPPED'
  | 'COURTESY_NOT_TRANSFERABLE'
  | 'TRANSFER_TICKET_NOT_VALID'
  | 'TRANSFER_NOT_ALLOWED'
  | 'TRANSFER_EVENT_CLOSED'
  | 'TRANSFER_TOO_LATE'
  | 'TRANSFER_NOT_RECEIVED'
  | 'TRANSFER_ONLY_TO_BUYER'
  | 'TRANSFER_LINK_INVALID'
  | 'TRANSFER_LINK_EXPIRED'
  | 'TRANSFER_LINK_OWN'
  // Reembolso
  | 'REFUND_NOT_IN_POLICY'
  | 'REFUND_ORDER_NOT_PAID'
  | 'REFUND_WHOLE_ORDER_ONLY'
  | 'REFUND_ALREADY_REQUESTED'
  | 'REFUND_TICKET_USED'
  | 'REFUND_AMOUNT_UNAVAILABLE';

export class TicketingDomainError extends Error {
  constructor(
    public readonly code: TicketingErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'TicketingDomainError';
  }
}

export class OrderNotFoundError extends TicketingDomainError {
  constructor(message = 'Pedido não encontrado.') {
    super('NOT_FOUND', message);
    this.name = 'OrderNotFoundError';
  }
}

export class TicketAlreadyCheckedInError extends TicketingDomainError {
  constructor(message = 'Este ingresso já entrou.') {
    super('TICKET_ALREADY_CHECKED_IN', message);
    this.name = 'TicketAlreadyCheckedInError';
  }
}

/** Compra contestada no banco: a entrada fica travada até a decisão (AGENTS.md §8.7). */
export class TicketDisputedError extends TicketingDomainError {
  constructor(
    message = 'A compra deste ingresso foi contestada no banco. A entrada fica suspensa até a decisão.'
  ) {
    super('TICKET_DISPUTED', message);
    this.name = 'TicketDisputedError';
  }
}

export class TicketNotEligibleForReviewError extends TicketingDomainError {
  constructor(
    message = 'Apenas participantes com ingresso utilizado e evento concluído podem avaliar.'
  ) {
    super('FORBIDDEN', message);
    this.name = 'TicketNotEligibleForReviewError';
  }
}
