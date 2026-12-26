import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getOrder: vi.fn(),
  getListing: vi.fn(),
  createPayment: vi.fn(),
  assertCanSell: vi.fn(),
  registerPayment: vi.fn(),
  getSeller: vi.fn(),
  getDocument: vi.fn(),
  step: vi.fn(),
  remind: vi.fn(),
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
vi.mock('../../domain/insights', () => ({ recordPurchaseStepUseCase: mocks.step }));
vi.mock('../../domain/notifications', () => ({ scheduleReminderPushUseCase: mocks.remind }));
vi.mock('../../domain/events', () => ({ getEventListingByIdUseCase: mocks.getListing }));
vi.mock('../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  paymentMethodsForService: (await import('../../domain/payment/utils/payoutRules'))
    .paymentMethodsForService,
  createPaymentForTicketOrderUseCase: mocks.createPayment,
  getSellerIdentityUseCase: mocks.getSeller,
}));
vi.mock('../../domain/partners', async () => {
  const { ListingVerificationError } = await import(
    '../../domain/partners/errors/listingVerificationError'
  );
  return {
    ListingVerificationError,
    assertListingCanSellUseCase: mocks.assertCanSell,
    getOwnerSalesDocumentUseCase: mocks.getDocument,
  };
});
vi.mock('./isPartnerSuspended', () => ({ isPartnerSuspended: vi.fn().mockResolvedValue(false) }));

import { FEE_ENV } from '../../test/fees';
import { ListingVerificationError } from '../../domain/partners/errors/listingVerificationError';
import { createTicketOrderPaymentIntentApplicationUseCase } from './createTicketOrderPaymentIntentApplicationUseCase';

const ORDER = {
  id: 'ord-1',
  buyerId: 'buyer-1',
  status: 'pending_payment',
  totalMinor: 5500,
  platformFeeMinor: 0,
  eventListingId: 'ev-1',
  occurrenceId: 'oc-1',
  expiresAt: null,
  subtotalMinor: 5000,
  discountMinor: 0,
  serviceFeeMinor: 500,
  paymentFeeMinor: 0,
  createdAt: '2026-12-01T12:00:00.000Z',
  salesPolicySnapshot: { cancellationPolicy: 'none' },
  eventSnapshot: {
    title: 'Luau',
    startsAt: '2026-12-20T22:00:00.000Z',
    endsAt: '2026-12-21T03:00:00.000Z',
    timeZone: 'America/Fortaleza',
    city: 'Jijoca de Jericoacoara',
  },
};
const ITEMS = [{ quantity: 2 }];

describe('createTicketOrderPaymentIntentApplicationUseCase (D12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
    mocks.step.mockResolvedValue(true);
    mocks.remind.mockResolvedValue(true);
    mocks.assertCanSell.mockResolvedValue({ accountKey: 'key-cnpj-1' });
    mocks.getOrder.mockResolvedValue({ order: ORDER, items: ITEMS });
    mocks.getSeller.mockResolvedValue({ ownerUid: 'p1', legalName: 'Duna Eventos Ltda.' });
    mocks.getDocument.mockResolvedValue('12.345.678/0001-90');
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
    mocks.getOrder.mockResolvedValue({
      order: { ...ORDER, status: 'payment_failed', expiresAt },
      items: ITEMS,
    });
    await expect(
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'buyer-1' }, { orderId: 'ord-1' })
    ).resolves.toMatchObject({ paymentIntentId: 'pi_1' });
    expect(mocks.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: 'pi_order_ord-1', payBy: expiresAt })
    );
    expect(mocks.registerPayment).toHaveBeenCalledWith('ord-1', 'pi_1');
  });

  it('o aviso único e a contagem nascem na primeira vez; retomar não repete (D56)', async () => {
    const waiting = { ...ORDER, expiresAt: '2099-01-01T00:00:00.000Z' };
    const open = () =>
      createTicketOrderPaymentIntentApplicationUseCase({ uid: 'buyer-1' }, { orderId: 'ord-1' });
    mocks.getOrder.mockResolvedValue({ order: waiting, items: ITEMS });
    await open();
    expect(mocks.remind).toHaveBeenCalledWith(
      expect.objectContaining({
        params: expect.objectContaining({ event: 'Luau', count: 2 }),
        link: { screen: 'purchases', id: 'ticket_order:ord-1' },
      }),
      new Date('2098-12-31T23:55:00.000Z')
    );
    expect(mocks.step).toHaveBeenCalledWith({
      itemId: 'ev-1',
      itemCollection: 'events',
      purchaseId: 'ord-1',
      step: 'purchase_payment_opened',
    });
    mocks.getOrder.mockResolvedValue({
      order: { ...waiting, paymentIntentId: 'pi_1' },
      items: ITEMS,
    });
    await open();
    expect(mocks.remind).toHaveBeenCalledOnce();
    expect(mocks.step).toHaveBeenCalledOnce();
  });

  it('a tela de pagar recebe o resumo, o prazo de cancelamento e quem vende (D56)', async () => {
    const { checkout } = await createTicketOrderPaymentIntentApplicationUseCase(
      { uid: 'buyer-1' },
      { orderId: 'ord-1' }
    );
    expect(checkout).toMatchObject({
      title: 'Luau',
      unit: 'ticket',
      quantity: 2,
      serviceFeeMinor: 500,
      totalMinor: 5500,
      cancellation: { fullUntil: '2026-12-08T12:00:00.000Z', partial: null },
      seller: { name: 'Duna Eventos Ltda.', cnpj: '12345678000190' },
    });
    expect(mocks.getDocument).toHaveBeenCalledWith('p1', 'key-cnpj-1');
  });

  it('devolve o total em cada forma de pagar, sem o segredo da cobrança (D57)', async () => {
    // Pix só para serviço em até 80 dias: a data fixa do pedido sai do prazo com o tempo.
    vi.useFakeTimers({ now: new Date('2026-12-01T12:00:00.000Z'), toFake: ['Date'] });
    const result = await createTicketOrderPaymentIntentApplicationUseCase(
      { uid: 'buyer-1' },
      { orderId: 'ord-1' }
    );
    vi.useRealTimers();
    expect(result.checkout?.quotes).toEqual({
      pix: { transactionFeeMinor: 67, totalMinor: 5567 },
      card: { transactionFeeMinor: 270, totalMinor: 5770 },
    });
    expect(JSON.stringify(result)).not.toContain('"cs"');
    // A taxa de serviço fica com a plataforma mesmo quando é o comprador quem paga.
    expect(mocks.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ totalMinor: 5500, platformFeeMinor: 500 })
    );
  });

  it('sem conseguir ler quem vende, o pagamento segue sem essa linha', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.getDocument.mockRejectedValueOnce(new Error('12.345.678/0001-90 ilegível'));
    const result = await createTicketOrderPaymentIntentApplicationUseCase(
      { uid: 'buyer-1' },
      { orderId: 'ord-1' }
    );
    expect(result).toMatchObject({ paymentIntentId: 'pi_1', checkout: { seller: null } });
    // O documento nunca vai para o registro (AGENTS.md §7.5).
    expect(JSON.stringify(log.mock.calls)).not.toContain('12.345.678');
    log.mockRestore();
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
