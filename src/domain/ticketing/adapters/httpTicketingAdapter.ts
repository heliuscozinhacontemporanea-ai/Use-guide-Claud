import { apiData, readApiBody } from '../../../shared/infrastructure/firebase/apiResponse';
import {
  type FirebaseApiFetchOptions,
  firebaseApiFetch,
} from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { PurchasePaymentStatus } from '../../../shared/hooks/usePaymentOutcome';
import type { PurchaseQuote } from '../../../shared/hooks/usePromoCode';
import type { PayPurchaseInput, PayPurchaseResult } from '../../../shared/utils/purchaseCheckout';
import type {
  CreateOrderPaymentIntentResult,
  CreateOrderResult,
  TicketingPort,
  TicketOrderQuoteInput,
} from '../ports/ticketingPort';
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

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/**
 * Corpo da resposta de uma rota de ingressos. Erro vira `ApiRequestError` com o código, e a tela escolhe
 * o texto (AGENTS.md §12.5): o adapter não monta frase.
 */
async function send(
  path: string,
  method: Method,
  body?: unknown,
  options: FirebaseApiFetchOptions = { requireAuth: true }
): Promise<Record<string, unknown>> {
  const response = await firebaseApiFetch(
    path,
    {
      method,
      ...(body === undefined
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    },
    options
  );
  return readApiBody(response);
}

/** O `data` da resposta, ou o corpo inteiro nas rotas que respondem sem envelope. */
async function sendData<T>(
  path: string,
  method: Method,
  body?: unknown,
  options?: FirebaseApiFetchOptions
): Promise<T> {
  return apiData<T>(await send(path, method, body, options));
}

/** Hora do servidor junto dos dados, para o relógio da reserva não depender do aparelho. */
function withServerNow<T extends { serverNow?: string }>(payload: Record<string, unknown>): T {
  const data = apiData<T>(payload);
  const serverNow = typeof payload.serverNow === 'string' ? payload.serverNow : data?.serverNow;
  return { ...data, serverNow: serverNow || new Date().toISOString() };
}

const id = encodeURIComponent;
const eventBase = (eventListingId: string, asAdmin: boolean) =>
  `/api/${asAdmin ? 'admin' : 'partners'}/events/${id(eventListingId)}`;

export class HttpTicketingAdapter implements TicketingPort {
  listPublicTicketTypes(occurrenceId: string): Promise<PublicTicketTypeProjection[]> {
    return sendData(
      `/api/ticketing/occurrences/${id(occurrenceId)}/ticket-types`,
      'GET',
      undefined,
      {
        requireAuth: false,
      }
    );
  }

  listManagementTicketTypes(occurrenceId: string): Promise<TicketType[]> {
    return sendData(`/api/ticketing/occurrences/${id(occurrenceId)}/ticket-types/manage`, 'GET');
  }

  createTicketType(input: Parameters<TicketingPort['createTicketType']>[0]): Promise<TicketType> {
    return sendData('/api/ticketing/ticket-types', 'POST', input);
  }

  updateTicketType(
    ticketTypeId: string,
    patch: Parameters<TicketingPort['updateTicketType']>[1]
  ): Promise<TicketType> {
    return sendData(`/api/ticketing/ticket-types/${id(ticketTypeId)}`, 'PATCH', patch);
  }

  deleteOrArchiveTicketType(ticketTypeId: string): Promise<{ mode: 'deleted' | 'archived' }> {
    return sendData(`/api/ticketing/ticket-types/${id(ticketTypeId)}`, 'DELETE');
  }

  quoteOrder(input: TicketOrderQuoteInput): Promise<PurchaseQuote> {
    return sendData('/api/ticketing/order-quotes', 'POST', input);
  }

  async createOrder(
    input: Parameters<TicketingPort['createOrder']>[0]
  ): Promise<CreateOrderResult> {
    return withServerNow<CreateOrderResult>(await send('/api/ticketing/orders', 'POST', input));
  }

  createOrderPaymentIntent(orderId: string): Promise<CreateOrderPaymentIntentResult> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/payment-intent`, 'POST', {});
  }

  payOrder(orderId: string, input: PayPurchaseInput): Promise<PayPurchaseResult> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/pay`, 'POST', input);
  }

  getOrderPaymentStatus(orderId: string): Promise<PurchasePaymentStatus> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/payment-status`, 'GET');
  }

  confirmOrderPaymentReturn(
    orderId: string,
    input: { paymentIntentId: string }
  ): Promise<{ orderStatus: TicketOrder['status']; paymentStatus: string }> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/confirm-return`, 'POST', input);
  }

  expireOrder(orderId: string): Promise<{ orderId: string; expired: boolean }> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/expire`, 'POST', {});
  }

  listUserOrders(): Promise<TicketOrder[]> {
    return sendData('/api/ticketing/orders', 'GET');
  }

  async getOrderItems(orderId: string): Promise<TicketOrderItem[]> {
    const { items } = await sendData<{ items: TicketOrderItem[] }>(
      `/api/ticketing/orders/${id(orderId)}`,
      'GET'
    );
    return items;
  }

  listUserTickets(): Promise<Ticket[]> {
    return sendData('/api/ticketing/tickets', 'GET');
  }

  getTicketQrToken(ticketId: string): Promise<TicketQrPass> {
    return sendData(`/api/ticketing/tickets/${id(ticketId)}/qr`, 'GET');
  }

  listOfflineCheckInChanges(sessionId: string, since: string): Promise<OfflineCheckInChanges> {
    return sendData(
      `/api/ticketing/check-in/offline-sessions/${id(sessionId)}/changes?since=${id(since)}`,
      'GET'
    );
  }

  // As rotas de transferência respondem sem envelope `data`; nenhum desses tipos tem campo `data`.
  createTransferLink(ticketId: string): Promise<TicketTransferLinkCreated> {
    return sendData('/api/ticket-transfers/links', 'POST', { ticketId });
  }

  async cancelTransferLink(ticketId: string): Promise<void> {
    await send(`/api/ticket-transfers/links/by-ticket/${id(ticketId)}`, 'DELETE');
  }

  previewTransferLink(linkId: string, token: string): Promise<TicketTransferLinkPreview> {
    return sendData(`/api/ticket-transfers/links/${id(linkId)}/preview`, 'POST', { token });
  }

  acceptTransferLink(linkId: string, token: string): Promise<{ ticketId: string }> {
    return sendData(`/api/ticket-transfers/links/${id(linkId)}/accept`, 'POST', { token });
  }

  returnTicketToBuyer(ticketId: string): Promise<{ ticketId: string }> {
    return sendData('/api/ticket-transfers/return', 'POST', { ticketId });
  }

  transferTicket(
    ticketId: string,
    username: string
  ): Promise<{ ticketId: string; recipient: { username: string; displayName: string | null } }> {
    return sendData('/api/ticket-transfers', 'POST', {
      ticketId,
      username: username.replace(/^@/, '').toLowerCase(),
    });
  }

  swapTicketQr(ticketId: string): Promise<TicketQrPass> {
    return sendData(`/api/ticketing/tickets/${id(ticketId)}/qr/swap`, 'POST', {});
  }

  requestRefund(
    orderId: string,
    input: { ticketId?: string; reason: string; idempotencyKey: string }
  ): Promise<Refund> {
    return sendData(`/api/ticketing/orders/${id(orderId)}/refund`, 'POST', input);
  }

  checkInTicket(input: {
    occurrenceId: string;
    ticketId?: string;
    qrToken?: string;
    /** Código de 8 caracteres do ingresso, quando o QR não lê (D20). */
    code?: string;
  }): Promise<GateCheckInResult> {
    return sendData('/api/ticketing/check-in', 'POST', input);
  }

  createOfflineCheckInSession(input: {
    occurrenceId: string;
    stationId: string;
    ttlHours?: number;
  }): Promise<OfflineCheckInSessionResponse> {
    return sendData('/api/ticketing/check-in/offline-sessions', 'POST', input);
  }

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
  }): Promise<{ results: OfflineCheckInSyncResult[] }> {
    return sendData('/api/ticketing/check-in/offline-sync', 'POST', input);
  }

  getEventSalesAnalytics(
    eventListingId: string,
    occurrenceId?: string,
    asAdmin = false
  ): Promise<EventSalesAnalytics> {
    const query = occurrenceId ? `?occurrenceId=${id(occurrenceId)}` : '';
    return sendData(`${eventBase(eventListingId, asAdmin)}/analytics${query}`, 'GET');
  }

  listEventOrders(eventListingId: string, asAdmin = false): Promise<TicketOrder[]> {
    return sendData(`${eventBase(eventListingId, asAdmin)}/orders`, 'GET');
  }

  listEventCheckIns(eventListingId: string, asAdmin = false): Promise<EventCheckIn[]> {
    return sendData(`${eventBase(eventListingId, asAdmin)}/check-ins`, 'GET');
  }

  listSessionEntries(eventListingId: string, occurrenceId: string): Promise<SessionEntry[]> {
    return sendData(
      `/api/partner-home/events/${id(eventListingId)}/sessions/${id(occurrenceId)}/entries`,
      'GET'
    );
  }

  listEventRefunds(eventListingId: string, asAdmin = false): Promise<Refund[]> {
    return sendData(`${eventBase(eventListingId, asAdmin)}/refunds`, 'GET');
  }
}
