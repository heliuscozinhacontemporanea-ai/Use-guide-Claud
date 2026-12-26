import { PromotionsDomainError } from '../../promotions';
import { TicketingDomainError, type TicketingErrorCode } from './ticketingDomainError';

/** Mapa único (AGENTS.md §10.2): o tipo exige um status para cada código novo. */
export const TICKETING_STATUS_BY_CODE: Record<TicketingErrorCode, number> = {
  INVALID_ARGUMENT: 400,
  FORBIDDEN: 403,
  EMAIL_NOT_VERIFIED: 403,
  ORGANIZER_NOT_SELLING: 403,
  NOT_FOUND: 404,
  LOT_NOT_FOUND: 404,
  OFFLINE_LIST_NOT_FOUND: 404,
  TICKET_NOT_FOUND: 404,
  TRANSFER_LINK_INVALID: 404,
  LOT_SOLD_OUT: 409,
  PAYMENT_ALREADY_STARTED: 409,
  NOT_ENOUGH_TICKETS: 409,
  TICKET_ALREADY_CHECKED_IN: 409,
  LATE_PAYMENT_REJECTED: 409,
  PAYMENT_MISMATCH: 409,
  TRANSFER_LINK_EXPIRED: 410,
  UNPROCESSABLE_ENTITY: 422,
  TERMS_NOT_ACCEPTED: 422,
  EVENT_DATE_NOT_ON_SALE: 422,
  SALES_NOT_STARTED: 422,
  SALES_ENDED: 422,
  LOT_NOT_ON_SALE: 422,
  LOT_QUANTITY_OUT_OF_RANGE: 422,
  TICKET_LIMIT_REACHED: 422,
  ORDER_EXPIRED: 422,
  ORDER_CANCELED: 422,
  ORGANIZER_NOT_VERIFIED: 422,
  USE_GUIDE_EVENT_NOT_SOLD: 422,
  LOT_ABOVE_CAPACITY: 422,
  LOT_BELOW_SOLD: 422,
  LOT_PRICE_LOCKED: 422,
  ABSORB_PRICE_TOO_LOW: 422,
  CONTACT_IN_TEXT: 422,
  LOT_SALES_PERIOD_INVALID: 422,
  TICKET_WRONG_DATE: 422,
  TICKET_DISPUTED: 422,
  TICKET_NOT_VALID: 422,
  QR_INVALID: 422,
  QR_REPLACED: 422,
  CHECK_IN_CODE_WRONG: 422,
  CHECK_IN_CODE_CLOSED: 422,
  OFFLINE_LIST_SALES_OPEN: 422,
  OFFLINE_LIST_TOO_EARLY: 422,
  OFFLINE_LIST_ENDED: 422,
  OFFLINE_LIST_INACTIVE: 422,
  TICKET_QR_UNAVAILABLE: 422,
  QR_ALREADY_SWAPPED: 422,
  COURTESY_NOT_TRANSFERABLE: 422,
  TRANSFER_TICKET_NOT_VALID: 422,
  TRANSFER_NOT_ALLOWED: 422,
  TRANSFER_EVENT_CLOSED: 422,
  TRANSFER_TOO_LATE: 422,
  TRANSFER_NOT_RECEIVED: 422,
  TRANSFER_ONLY_TO_BUYER: 422,
  TRANSFER_LINK_OWN: 422,
  REFUND_NOT_IN_POLICY: 422,
  REFUND_ORDER_NOT_PAID: 422,
  REFUND_WHOLE_ORDER_ONLY: 422,
  REFUND_ALREADY_REQUESTED: 422,
  REFUND_TICKET_USED: 422,
  REFUND_AMOUNT_UNAVAILABLE: 422,
  CHECK_IN_CODE_LOCKED: 429,
  SERVICE_UNAVAILABLE: 503,
};

/** Códigos genéricos que erros de outros domínios também usam. */
const GENERIC_STATUS: Record<string, number> = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
};

export interface TicketingHttpError {
  status: number;
  code: string;
  message: string;
}

/**
 * Status e código estável de um erro de ingressos (AGENTS.md §10.2), para os controllers do domínio
 * e da camada de interface. `null` é erro inesperado: quem chama responde 500 sem o detalhe.
 */
export function ticketingHttpError(error: unknown): TicketingHttpError | null {
  // Cupom recusado na compra: a tela traduz pelo código (inválido, encerrado, esgotado, já usado).
  if (error instanceof PromotionsDomainError) {
    return { status: 422, code: error.code, message: error.message };
  }
  if (error instanceof TicketingDomainError) {
    return {
      status: TICKETING_STATUS_BY_CODE[error.code],
      code: error.code,
      message: error.message,
    };
  }
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code);
    const status = GENERIC_STATUS[code];
    if (status) {
      return {
        status,
        code,
        message: error instanceof Error ? error.message : 'Erro na operação.',
      };
    }
  }
  return null;
}
