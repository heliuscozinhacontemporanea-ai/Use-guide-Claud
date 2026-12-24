import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ create: vi.fn(), queue: vi.fn() }));
vi.mock('../../../domain/ticketing', () => ({ createTicketOrderUseCase: m.create }));
vi.mock('../emails/queuePurchaseEmail', () => ({ queuePurchaseConfirmedEmail: m.queue }));

import { createTicketOrderApplicationUseCase } from './createTicketOrderApplicationUseCase';

const create = () => createTicketOrderApplicationUseCase({ uid: 'ana' } as never, {} as never);

describe('createTicketOrderApplicationUseCase', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.queue.mockResolvedValue(undefined);
  });

  it('gratuito já nasce pago: o e-mail sai daqui', async () => {
    m.create.mockResolvedValue({
      order: { id: 'o1', buyerId: 'ana', status: 'paid', totalMinor: 0 },
    });
    await create();
    expect(m.queue).toHaveBeenCalledWith({ type: 'ticket_order', id: 'o1' }, 'ana');
  });

  it('pedido a pagar espera o aviso do Stripe', async () => {
    m.create.mockResolvedValue({
      order: { id: 'o1', buyerId: 'ana', status: 'pending_payment', totalMinor: 8000 },
    });
    await create();
    expect(m.queue).not.toHaveBeenCalled();
  });

  it('fila fora do ar não desfaz a compra gratuita', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.create.mockResolvedValue({
      order: { id: 'o1', buyerId: 'ana', status: 'paid', totalMinor: 0 },
    });
    m.queue.mockRejectedValue(new Error('fora do ar'));
    await expect(create()).resolves.toMatchObject({ order: { id: 'o1' } });
  });
});
