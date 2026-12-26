import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ create: vi.fn(), queue: vi.fn(), step: vi.fn() }));
vi.mock('../../../domain/ticketing', () => ({ createTicketOrderUseCase: m.create }));
vi.mock('../../../domain/insights', () => ({ recordPurchaseStepUseCase: m.step }));
vi.mock('../emails/queuePurchaseEmail', () => ({ queuePurchaseConfirmedEmail: m.queue }));

import { createTicketOrderApplicationUseCase } from './createTicketOrderApplicationUseCase';

const create = () => createTicketOrderApplicationUseCase({ uid: 'ana' } as never, {} as never);

describe('createTicketOrderApplicationUseCase', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.queue.mockResolvedValue(undefined);
    m.step.mockResolvedValue(true);
  });

  it('gratuito já nasce pago: o e-mail sai daqui', async () => {
    m.create.mockResolvedValue({
      order: { id: 'o1', eventListingId: 'ev', buyerId: 'ana', status: 'paid', totalMinor: 0 },
    });
    await create();
    expect(m.queue).toHaveBeenCalledWith({ type: 'ticket_order', id: 'o1' }, 'ana');
    expect(m.step.mock.calls.map(([input]) => input)).toEqual([
      { itemId: 'ev', itemCollection: 'events', purchaseId: 'o1', step: 'purchase_reserved' },
      {
        itemId: 'ev',
        itemCollection: 'events',
        purchaseId: 'o1',
        step: 'purchase_payment_opened',
      },
      { itemId: 'ev', itemCollection: 'events', purchaseId: 'o1', step: 'purchase_paid' },
    ]);
  });

  it('pedido a pagar espera o aviso do Stripe', async () => {
    m.create.mockResolvedValue({
      order: { id: 'o1', buyerId: 'ana', status: 'pending_payment', totalMinor: 8000 },
    });
    await create();
    expect(m.queue).not.toHaveBeenCalled();
    expect(m.step).toHaveBeenCalledOnce();
  });

  it('fila ou contagem fora do ar não desfaz a compra gratuita', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.step.mockRejectedValue(new Error('fora do ar'));
    m.create.mockResolvedValue({
      order: { id: 'o1', buyerId: 'ana', status: 'paid', totalMinor: 0 },
    });
    m.queue.mockRejectedValue(new Error('fora do ar'));
    await expect(create()).resolves.toMatchObject({ order: { id: 'o1' } });
  });
});
