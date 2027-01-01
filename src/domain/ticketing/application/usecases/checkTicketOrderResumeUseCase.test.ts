import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ items: vi.fn(), types: vi.fn() }));
vi.mock('../../factory', () => ({
  ticketingAdapter: { getOrderItems: m.items, listPublicTicketTypes: m.types },
}));

import { checkTicketOrderResumeUseCase } from './checkTicketOrderResumeUseCase';

const lot = (availableQuantity: number, status = 'on_sale') => ({
  id: 'tt1',
  status,
  availableQuantity,
  minPerOrder: 1,
  maxPerOrder: 5,
});
const check = () => checkTicketOrderResumeUseCase({ id: 'ord-1', occurrenceId: 'oc1' });

describe('continuar um pedido de ingressos (D56)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.items.mockResolvedValue([{ ticketTypeId: 'tt1', quantity: 2 }]);
  });

  it('ainda há: devolve a data e as quantidades', async () => {
    m.types.mockResolvedValue([lot(2)]);
    await expect(check()).resolves.toEqual({
      state: 'open',
      choice: { occurrenceId: 'oc1', quantities: { tt1: 2 } },
    });
    expect(m.items).toHaveBeenCalledWith('ord-1');
  });

  it('separa esgotado de ingresso que não dá para todos', async () => {
    m.types.mockResolvedValue([lot(1)]);
    await expect(check()).resolves.toEqual({ state: 'tooFew' });
    m.types.mockResolvedValue([lot(0, 'sold_out')]);
    await expect(check()).resolves.toEqual({ state: 'soldOut' });
    m.types.mockResolvedValue([]);
    await expect(check()).resolves.toEqual({ state: 'soldOut' });
  });
});
