import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getOrder: vi.fn(),
  getListing: vi.fn(),
  createPayment: vi.fn(),
  assertCanSell: vi.fn(),
  registerPayment: vi.fn(),
}));

vi.mock('../../domain/ticketing', async () => {
  const { TicketingDomainError } = await import(
    '../../domain/ticketing/errors/ticketingDomainError'
  );
  return {
    TicketingDomainError,
    getTicketOrderUseCase: mocks.getOrder,
    confirmTicketOrderPaymentUseCase: vi.fn(),
    registerTicketOrderPaymentUseCase: mocks.registerPayment,
  };
});
vi.mock('../../domain/events', () => ({ getEventListingByIdUseCase: mocks.getListing }));
vi.mock('../../domain/payment', () => ({
  createPaymentForTicketOrderUseCase: mocks.createPayment,
}));
vi.mock('../../domain/partners', async () => {
  const { ListingVerificationError } = await import(
    '../../domain/partners/errors/listingVerificationError'
  );
  return { ListingVerificationError, assertListingCanSellUseCase: mocks.assertCanSell };
});
vi.mock('./isPartnerSuspended', () => ({ isPartnerSuspended: vi.fn().mockResolvedValue(false) }));

import { ListingVerificationError } from '../../domain/partners/errors/listingVerificationError';
import { createTicketOrderPaymentIntentApplicationUseCase } from './createTicketOrderPaymentIntentApplicationUseCase';

const ORDER = {
  id: 'ord-1',
  buyerId: 'buyer-1',
  status: 'pending_payment',
  totalMinor: 5000,
  platformFeeMinor: 500,
  eventListingId: 'ev-1',
  occurrenceId: 'oc-1',
  expiresAt: null,
};

describe('createTicketOrderPaymentIntentApplicationUseCase (D12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.assertCanSell.mockResolvedValue({ accountKey: 'key-cnpj-1' });
    mocks.getOrder.mockResolvedValue({ order: ORDER });
    mocks.getListing.mockResolvedValue({
      id: 'ev-1',
      ownerId: 'p1',
      establishmentId: 'item-1',
      title: 'Luau',
    });
    mocks.createPayment.mockResolvedValue({
      paymentIntentId: 'pi_1',
      clientSecret: 'cs',
      status: 'requires_payment_method',
    });
  });

  it('confere a verificação do estabelecimento do evento antes de cobrar', async () => {
    await createTicketOrderPaymentIntentApplicationUseCase(
      { uid: 'buyer-1' },
      { orderId: 'ord-1' }
    );
    expect(mocks.assertCanSell).toHaveBeenCalledWith('item-1');
    expect(mocks.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ sellerAccountKey: 'key-cnpj-1' })
    );
  });

  it('uma cobrança por pedido, com o prazo dele, guardada antes de o app poder pagar (D52)', async () => {
    const expiresAt = '2099-01-01T00:00:00.000Z';
    mocks.getOrder.mockResolvedValue({ order: { ...ORDER, status: 'payment_failed', expiresAt } });
    await expect(
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'buyer-1' }, { orderId: 'ord-1' })
    ).resolves.toMatchObject({ clientSecret: 'cs' });
    expect(mocks.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: 'pi_order_ord-1', payBy: expiresAt })
    );
    expect(mocks.registerPayment).toHaveBeenCalledWith('ord-1', 'pi_1');
  });

  it('pedido de outra pessoa não é cobrado', async () => {
    await expect(
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'outra' }, { orderId: 'ord-1' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(mocks.createPayment).not.toHaveBeenCalled();
  });

  it('estabelecimento não verificado: não cria o pagamento', async () => {
    mocks.assertCanSell.mockRejectedValueOnce(
      new ListingVerificationError('LISTING_NOT_VERIFIED', 'x')
    );
    await expect(
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'buyer-1' }, { orderId: 'ord-1' })
    ).rejects.toMatchObject({ code: 'ORGANIZER_NOT_VERIFIED' });
    expect(mocks.createPayment).not.toHaveBeenCalled();
  });

  it.each([
    ['cancelado', { status: 'canceled' }, 'ORDER_CANCELED'],
    ['expirado', { status: 'expired' }, 'ORDER_EXPIRED'],
    ['com a reserva vencida', { expiresAt: '2020-01-01T00:00:00.000Z' }, 'ORDER_EXPIRED'],
  ])('pedido %s não é cobrado, e o motivo sai no código', async (_name, over, code) => {
    mocks.getOrder.mockResolvedValue({ order: { ...ORDER, ...over } });
    await expect(
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'buyer-1' }, { orderId: 'ord-1' })
    ).rejects.toMatchObject({ code });
    expect(mocks.createPayment).not.toHaveBeenCalled();
  });
});
