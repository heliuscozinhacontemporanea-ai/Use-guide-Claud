import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ get: vi.fn(), quote: vi.fn() }));
vi.mock('../usecases/getTicketOrderUseCase', () => ({ getTicketOrderUseCase: m.get }));

vi.mock('../usecases/quoteTicketOrderUseCase', () => ({ quoteTicketOrderUseCase: m.quote }));

import { PromotionsDomainError } from '../../promotions';
import { TicketOrderController } from './ticketOrderController';

const RESULT = {
  serverNow: '2026-12-22T12:00:00.000Z',
  order: {
    id: 'o1',
    eventListingId: 'ev1',
    status: 'paid',
    totalMinor: 10300,
    buyerId: 'ana',
    buyerSnapshot: { name: 'Ana Souza Lima', email: 'ana@exemplo.com' },
  },
  items: [{ id: 'i1', holders: ['Bruno Dias'] }],
  tickets: [{ id: 't1', holderName: 'Bruno Dias' }],
};

async function getOrderAs(user: { uid: string; admin?: boolean }) {
  m.get.mockResolvedValue(RESULT);
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  await TicketOrderController.getOrder(
    { params: { id: 'o1' }, user } as never,
    res as unknown as Response
  );
  return JSON.stringify(res.json.mock.calls[0]?.[0]);
}

describe('TicketOrderController.getOrder (§7.9 regra 4)', () => {
  it('quem organiza vê a venda, sem nome nem e-mail de quem comprou ou vai usar', async () => {
    const body = await getOrderAs({ uid: 'dono' });
    expect(body).toContain('"id":"o1"');
    for (const secret of ['ana@exemplo.com', 'Ana Souza Lima', 'Bruno Dias']) {
      expect(body).not.toContain(secret);
    }
  });

  it('quem comprou vê o pedido inteiro', async () => {
    expect(await getOrderAs({ uid: 'ana' })).toContain('Bruno Dias');
  });
});

describe('TicketOrderController.quoteOrder (D56)', () => {
  const BODY = { occurrenceId: 'occ1', items: [{ ticketTypeId: 'tt1', quantity: 2 }] };

  async function quote(body: unknown, user: { uid: string } | undefined = { uid: 'ana' }) {
    const res = { status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    await TicketOrderController.quoteOrder({ body, user } as never, res as unknown as Response);
    return { status: res.status.mock.calls[0]?.[0], body: res.json.mock.calls[0]?.[0] };
  }

  it('recusa sem login e com valor vindo do cliente', async () => {
    const res = { status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    await TicketOrderController.quoteOrder({ body: BODY } as never, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(401);
    expect((await quote({ ...BODY, totalMinor: 1 })).status).toBe(400);
    expect((await quote({ ...BODY, items: [] })).status).toBe(400);
    expect(m.quote).not.toHaveBeenCalled();
  });

  it('cupom recusado sai com o motivo no código', async () => {
    m.quote.mockRejectedValueOnce(new PromotionsDomainError('PROMO_EXPIRED', 'x'));
    expect(await quote({ ...BODY, promoCode: 'DUNA10' })).toMatchObject({
      status: 422,
      body: { error: { code: 'PROMO_EXPIRED' } },
    });
  });
});
