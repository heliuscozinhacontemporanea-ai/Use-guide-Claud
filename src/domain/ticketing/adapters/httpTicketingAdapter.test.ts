import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';

const fetchApi = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/infrastructure/firebase/firebaseApiFetch', () => ({
  firebaseApiFetch: fetchApi,
}));

const { HttpTicketingAdapter } = await import('./httpTicketingAdapter');

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const adapter = new HttpTicketingAdapter();

describe('HttpTicketingAdapter', () => {
  beforeEach(() => fetchApi.mockReset());

  it('erro da API vira ApiRequestError com o código, sem frase montada no adapter', async () => {
    fetchApi.mockResolvedValue(
      json(409, {
        error: { code: 'TICKET_ALREADY_CHECKED_IN', message: 'Este ingresso já entrou.' },
      })
    );
    const failure = adapter.checkInTicket({ occurrenceId: 'o1', code: 'ABCD2345' });
    await expect(failure).rejects.toBeInstanceOf(ApiRequestError);
    await expect(failure).rejects.toMatchObject({
      code: 'TICKET_ALREADY_CHECKED_IN',
      message: 'TICKET_ALREADY_CHECKED_IN',
      serverMessage: 'Este ingresso já entrou.',
    });
  });

  it('sem resposta no formato da API, o erro é INTERNAL_ERROR e não traz frase', async () => {
    fetchApi.mockResolvedValue(new Response('<html>502</html>', { status: 502 }));
    await expect(adapter.listUserTickets()).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
      serverMessage: undefined,
    });
  });

  it('a compra mantém o código do e-mail não confirmado e do cupom para a tela traduzir', async () => {
    fetchApi.mockResolvedValue(json(403, { error: { code: 'EMAIL_NOT_VERIFIED', message: 'x' } }));
    await expect(adapter.createOrder({} as never)).rejects.toMatchObject({
      message: 'EMAIL_NOT_VERIFIED',
    });
    fetchApi.mockResolvedValue(json(422, { error: { code: 'PROMO_EXPIRED', message: 'x' } }));
    await expect(adapter.createOrder({} as never)).rejects.toMatchObject({
      message: 'PROMO_EXPIRED',
    });
  });

  it('a compra devolve os dados com a hora do servidor', async () => {
    fetchApi.mockResolvedValue(
      json(201, { data: { order: { id: 'ord1' } }, serverNow: '2026-12-19T12:00:00.000Z' })
    );
    await expect(adapter.createOrder({} as never)).resolves.toEqual({
      order: { id: 'ord1' },
      serverNow: '2026-12-19T12:00:00.000Z',
    });
  });

  it('lista pública vai sem login; gestão e transferência vão com login', async () => {
    fetchApi.mockResolvedValue(json(200, { data: [] }));
    await adapter.listPublicTicketTypes('o 1');
    expect(fetchApi).toHaveBeenLastCalledWith(
      '/api/ticketing/occurrences/o%201/ticket-types',
      { method: 'GET' },
      { requireAuth: false }
    );

    fetchApi.mockResolvedValue(json(200, { ticketId: 't1', recipient: { username: 'ana' } }));
    await expect(adapter.transferTicket('t1', '@Ana')).resolves.toEqual({
      ticketId: 't1',
      recipient: { username: 'ana' },
    });
    expect(fetchApi).toHaveBeenLastCalledWith(
      '/api/ticket-transfers',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ ticketId: 't1', username: 'ana' }),
      }),
      { requireAuth: true }
    );
  });

  it('relatórios do evento usam a rota do parceiro ou a do admin', async () => {
    fetchApi.mockResolvedValue(json(200, { data: [] }));
    await adapter.listEventOrders('ev1');
    expect(fetchApi).toHaveBeenLastCalledWith(
      '/api/partners/events/ev1/orders',
      { method: 'GET' },
      { requireAuth: true }
    );
    await adapter.getEventSalesAnalytics('ev1', 'oc1', true);
    expect(fetchApi).toHaveBeenLastCalledWith(
      '/api/admin/events/ev1/analytics?occurrenceId=oc1',
      { method: 'GET' },
      { requireAuth: true }
    );
  });
});
