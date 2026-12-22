import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../events', () => ({
  createEventAuditLogUseCase: vi.fn().mockResolvedValue(undefined),
  getEventListingByIdUseCase: vi.fn(),
  getEventOccurrenceByIdUseCase: vi.fn(),
}));
vi.mock('../../promotions', () => ({
  computePromoDiscount: vi.fn(),
  getPromoCodeForCheckoutUseCase: vi.fn(),
  releasePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
  reservePromoUseUseCase: vi.fn(),
  restorePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
}));

import { getEventOccurrenceByIdUseCase } from '../../events';
import type { TicketingPort } from '../ports/ticketingPort';
import { TicketOrderService } from './ticketOrderService';

const ORDER = {
  id: 'ord-1',
  buyerId: 'buyer-1',
  occurrenceId: 'occ-1',
  status: 'pending_payment',
  totalMinor: 11000,
  paymentIntentId: 'pi_1',
  buyerSnapshot: { name: 'Quem comprou', email: 'compra@exemplo.test' },
};
const ITEM = {
  id: 'it-1',
  ticketTypeId: 'tt-1',
  quantity: 2,
  unitPriceMinor: 5500,
  totalMinor: 11000,
  ticketTypeSnapshot: { name: 'Pista', kind: 'paid' },
  holders: [{ name: 'Quem vai', email: 'vai@exemplo.test' }],
};
const PAID = { orderId: 'ord-1', paymentIntentId: 'pi_1', amountMinor: 11000 };

function setup(order: Record<string, unknown> = ORDER) {
  const port = {
    getOrderById: vi.fn().mockResolvedValue(order),
    listOrderItemsByOrderId: vi.fn().mockResolvedValue([ITEM]),
    setOrderPaymentIntent: vi.fn().mockResolvedValue(undefined),
    confirmOrderPaymentAndIssueTicketsAtomic: vi
      .fn()
      .mockResolvedValue({ order, tickets: [], alreadyPaid: false }),
  };
  return { port, service: new TicketOrderService(port as unknown as TicketingPort) };
}

describe('pagamento do pedido de ingresso (D52)', () => {
  beforeEach(() => {
    vi.stubEnv('TICKET_QR_SECRET', 'chave-de-teste-com-mais-de-32-caracteres');
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
      id: 'occ-1',
      status: 'scheduled',
      endsAt: '2099-01-01T00:00:00.000Z',
      capacity: 100,
    } as never);
  });

  it('guarda no pedido o pagamento criado para ele', async () => {
    const { port, service } = setup();
    await service.registerOrderPayment('ord-1', 'pi_1');
    expect(port.setOrderPaymentIntent).toHaveBeenCalledWith('ord-1', 'pi_1');
  });

  it.each([
    ['de outro pedido', { paymentIntentId: 'pi_outro' }],
    ['com outro valor', { amountMinor: 100 }],
    ['sem identificação', { paymentIntentId: undefined }],
  ])('recusa pagamento %s', async (_name, over) => {
    const { port, service } = setup();
    await expect(service.confirmTicketOrderPayment({ ...PAID, ...over })).rejects.toMatchObject({
      code: 'PAYMENT_MISMATCH',
    });
    expect(port.confirmOrderPaymentAndIssueTicketsAtomic).not.toHaveBeenCalled();
  });

  it('recusa pagamento quando nenhum foi criado para o pedido', async () => {
    const { service } = setup({ ...ORDER, paymentIntentId: undefined });
    await expect(service.confirmTicketOrderPayment(PAID)).rejects.toMatchObject({
      code: 'PAYMENT_MISMATCH',
    });
  });

  it('pedido grátis é confirmado sem pagamento', async () => {
    const { port, service } = setup({ ...ORDER, totalMinor: 0, paymentIntentId: undefined });
    await service.confirmTicketOrderPayment({ orderId: 'ord-1' });
    expect(port.confirmOrderPaymentAndIssueTicketsAtomic).toHaveBeenCalled();
  });

  it('cada ingresso sai no nome de quem vai usar; sem nome, no de quem comprou', async () => {
    const { port, service } = setup();
    await service.confirmTicketOrderPayment({ ...PAID, paymentMethod: 'pix' });
    const input = port.confirmOrderPaymentAndIssueTicketsAtomic.mock.calls[0]?.[0];
    expect(input).toMatchObject({ paymentMethod: 'pix', occurrenceCapacity: 100 });
    expect(input.ticketsToIssue).toEqual([
      expect.objectContaining({ holderName: 'Quem vai', holderEmail: 'vai@exemplo.test' }),
      expect.objectContaining({ holderName: 'Quem comprou', holderEmail: 'compra@exemplo.test' }),
    ]);
  });

  it.each([
    ['cancelada', { status: 'canceled', endsAt: '2099-01-01T00:00:00.000Z' }],
    ['encerrada', { status: 'scheduled', endsAt: '2020-01-01T00:00:00.000Z' }],
  ])('data %s não aceita pagamento atrasado', async (_name, occurrence) => {
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
      id: 'occ-1',
      capacity: 100,
      ...occurrence,
    } as never);
    const { port, service } = setup();
    await service.confirmTicketOrderPayment(PAID);
    expect(port.confirmOrderPaymentAndIssueTicketsAtomic).toHaveBeenCalledWith(
      expect.objectContaining({ occurrenceCapacity: null })
    );
  });
});
