import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUYER_TERMS_VERSION } from '../../../shared/kernel/legalTerms';
import { FEE_ENV } from '../../../test/fees';
import type { TicketingPort } from '../ports/ticketingPort';
import type { Refund, TicketOrder, TicketType } from '../types/ticketingTypes';
import { CheckInService } from './checkInService';
import { TicketHolderService } from './ticketHolderService';
import { TicketingReportService } from './ticketingReportService';
import { TicketOrderService } from './ticketOrderService';
import { TicketTypeService } from './ticketTypeService';

vi.mock('../../gateStaff', () => ({
  isActiveGateStaffUseCase: vi.fn(
    async (scope: { id: string }, uid: string) => scope.id === 'evt_1' && uid === 'equipe_1'
  ),
  wasGateStaffAtUseCase: vi.fn(async () => false),
}));

vi.mock('../../events', () => ({
  EventNotFoundError: class extends Error {
    code = 'NOT_FOUND';
  },
  EventOwnershipError: class extends Error {
    code = 'FORBIDDEN';
  },
  getEventListingByIdUseCase: vi.fn(),
  getEventOccurrenceByIdUseCase: vi.fn(),
  recordEventAuditLogUseCase: vi.fn().mockResolvedValue(undefined),
  createEventAuditLogUseCase: vi.fn().mockResolvedValue(undefined),
  updateEventListingPricingSummaryUseCase: vi.fn().mockResolvedValue(undefined),
  listEventOccurrencesUseCase: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../promotions', () => ({
  computePromoDiscount: vi.fn(),
  getPromoCodeForCheckoutUseCase: vi.fn(),
  reservePromoUseUseCase: vi.fn(),
  releasePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
  restorePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
}));

import { getEventListingByIdUseCase, getEventOccurrenceByIdUseCase } from '../../events';
import {
  computePromoDiscount,
  getPromoCodeForCheckoutUseCase,
  releasePromoUseUseCase,
  reservePromoUseUseCase,
} from '../../promotions';

function createMockTicketType(overrides: Partial<TicketType> = {}): TicketType {
  return {
    id: 'tt_1',
    occurrenceId: 'occ_1',
    eventListingId: 'evt_1',
    name: '1º Lote',
    kind: 'paid',
    priceMinor: 5000,
    currency: 'BRL',
    quantity: 50,
    soldCount: 0,
    reservedCount: 0,
    minPerOrder: 1,
    maxPerOrder: 5,
    status: 'on_sale',
    visibility: 'public',
    requiresEligibilityProof: false,
    sortOrder: 0,
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('serviços de ticketing', () => {
  let mockPort: TicketingPort;
  let services: {
    types: TicketTypeService;
    orders: TicketOrderService;
    holders: TicketHolderService;
    checkIn: CheckInService;
    reports: TicketingReportService;
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    // O evento do teste é em 20/12/2026: sem relógio fixo, os testes passam a falhar nessa data.
    vi.useFakeTimers({ now: new Date('2026-12-01T12:00:00.000Z'), toFake: ['Date'] });
    vi.stubEnv('TICKET_QR_SECRET', 'test-ticket-qr-secret-with-32-chars!');
    for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
    vi.clearAllMocks();

    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
      id: 'occ_1',
      eventListingId: 'evt_1',
      startsAt: '2026-12-20T20:00:00.000Z',
      endsAt: '2026-12-21T02:00:00.000Z',
      status: 'scheduled',
      capacity: 100,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    });

    vi.mocked(getEventListingByIdUseCase).mockResolvedValue({
      id: 'evt_1',
      ownerId: 'partner_1',
      partnerId: 'partner_1',
      organizerId: 'partner_1',
      title: 'Sunset Kitesurf Party',
      name: 'Sunset Kitesurf Party',
      summary: 'Festa',
      description: 'Festa na praia',
      category: 'party',
      eventCategory: 'party',
      coverImage: 'https://example.com/img.jpg',
      image: 'https://example.com/img.jpg',
      images: [],
      visibility: 'public',
      status: 'published',
      isActive: true,
      location: { name: 'Praia do Preá' },
      salesPolicy: {
        cancellationPolicy: 'flexible',
        serviceFeeMode: 'pass_to_buyer',
        allowTicketTransfer: true,
      },
      entryType: 'pago',
      pricingMode: 'paid',
      ratingSummary: { average: 0, count: 0 },
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    });

    mockPort = {
      createTicketType: vi
        .fn()
        .mockImplementation(async (input) => createMockTicketType({ ...input, id: 'tt_created' })),
      getTicketTypeById: vi.fn().mockResolvedValue(createMockTicketType()),
      listTicketTypesByOccurrenceId: vi.fn().mockResolvedValue([createMockTicketType()]),
      updateTicketType: vi
        .fn()
        .mockImplementation(async (_id, patch) => createMockTicketType(patch)),
      deleteTicketType: vi.fn().mockResolvedValue(undefined),
      reserveInventoryAndCreateOrderAtomic: vi.fn().mockImplementation(async (input) => ({
        order: {
          id: 'ord_1',
          buyerId: input.buyerId,
          eventListingId: input.eventListingId,
          occurrenceId: input.occurrenceId,
          status: input.issueImmediately ? 'paid' : 'pending_payment',
          currency: 'BRL',
          subtotalMinor: input.subtotalMinor,
          discountMinor: input.discountMinor,
          platformFeeMinor: input.platformFeeMinor,
          paymentFeeMinor: 0,
          serviceFeeMinor: input.serviceFeeMinor,
          totalMinor: input.totalMinor,
          code: 'UG-7K4M-9XWR',
          buyerSnapshot: input.buyerSnapshot,
          salesPolicySnapshot: input.salesPolicySnapshot,
          idempotencyKey: input.idempotencyKey,
          createdAt: '2026-10-05T00:00:00.000Z',
          updatedAt: '2026-10-05T00:00:00.000Z',
        },
        items: [],
        reservations: [],
        issuedTickets: [],
        isIdempotentReplay: false,
      })),
      confirmOrderPaymentAndIssueTicketsAtomic: vi.fn(),
      expireOrderAndReleaseInventoryAtomic: vi.fn(),
      getOrderById: vi.fn(),
      getOrderByIdempotencyKey: vi.fn(),
      listOrderItemsByOrderId: vi.fn().mockResolvedValue([]),
      listOrdersByBuyerId: vi.fn().mockResolvedValue([]),
      listOrdersByOccurrenceId: vi.fn().mockResolvedValue([]),
      listOrdersByEventListingId: vi.fn().mockResolvedValue([]),
      listExpiredPendingOrders: vi.fn().mockResolvedValue([]),
      setOrderPaymentIntent: vi.fn().mockResolvedValue(undefined),
      transitionOrderStatus: vi.fn(),
      markOrderDisputed: vi.fn(),
      restoreDisputedOrder: vi.fn(),
      endDisputedOrder: vi.fn(),
      getTicketById: vi.fn(),
      getTicketByQrTokenHash: vi.fn(),
      listTicketsByOrderId: vi.fn().mockResolvedValue([]),
      listTicketsByOwnerUserId: vi.fn().mockResolvedValue([]),
      listTicketsByOccurrenceId: vi.fn().mockResolvedValue([]),
      listTicketsByEventListingId: vi.fn().mockResolvedValue([]),
      updateTicketStatus: vi.fn(),
      checkInTicketAtomic: vi.fn(),
      listCheckInsByOccurrenceId: vi.fn().mockResolvedValue([]),
      listCheckInsByEventListingId: vi.fn().mockResolvedValue([]),
      createRefundAtomic: vi.fn(),
      updateRefundStatus: vi.fn(),
      getRefundById: vi.fn(),
      listRefundsByOrderId: vi.fn().mockResolvedValue([]),
      listRefundsByEventListingId: vi.fn().mockResolvedValue([]),
      transferTicketAtomic: vi.fn(),
      moveOrdersAndTicketsToOccurrenceAtomic: vi.fn(),
      createWaitlistEntry: vi.fn(),
      listWaitlistByOccurrenceId: vi.fn().mockResolvedValue([]),
      createOfflineCheckInSession: vi.fn(),
      getOfflineCheckInSessionById: vi.fn(),
      syncOfflineCheckInsAtomic: vi.fn(),
      anonymizeUser: vi.fn(),
      listTicketsChangedSince: vi.fn().mockResolvedValue([]),
      listTicketsByEventTime: vi.fn().mockResolvedValue([]),
      swapTicketQr: vi.fn(),
      createTransferLink: vi.fn(),
      getTransferLink: vi.fn(),
      claimTransferLink: vi.fn(),
      releaseTransferLink: vi.fn(),
      cancelTransferLinksForTicket: vi.fn(),
      countCheckInCodeFailures: vi.fn().mockResolvedValue(0),
      addCheckInCodeFailure: vi.fn().mockResolvedValue(undefined),
      listTicketTypesToTranslate: vi.fn().mockResolvedValue([]),
      settleTicketTypeTranslation: vi.fn(),
    };

    const mockQrTokenPort = {
      issue: vi.fn().mockReturnValue('UGT1.mock.sig'),
      verify: vi.fn(),
      publicKeys: vi.fn().mockReturnValue([{ kid: 'key_mock', publicKeyJwk: { kty: 'OKP' } }]),
    };

    services = {
      types: new TicketTypeService(mockPort),
      orders: new TicketOrderService(mockPort),
      holders: new TicketHolderService(mockPort),
      checkIn: new CheckInService(mockPort, mockQrTokenPort),
      reports: new TicketingReportService(mockPort),
    };
  });

  it('prevents changing priceMinor on a ticketType with existing sales or reservations', async () => {
    vi.mocked(mockPort.getTicketTypeById).mockResolvedValueOnce(
      createMockTicketType({ soldCount: 2 })
    );

    await expect(
      services.types.updateTicketType({ uid: 'partner_1' }, 'tt_1', { priceMinor: 8000 })
    ).rejects.toThrow(/o preço não muda mais/);
  });

  it('evento do Use Guide não ganha lote: não vende ingresso pelo app (F4)', async () => {
    const listing = await getEventListingByIdUseCase('evt_1');
    vi.mocked(getEventListingByIdUseCase).mockResolvedValueOnce({
      ...(listing as NonNullable<typeof listing>),
      ownerId: 'useguide',
    });
    await expect(
      services.types.createTicketType(
        { uid: 'admin_1', admin: true },
        {
          occurrenceId: 'occ_1',
          name: 'Pista',
          kind: 'paid',
          priceMinor: 5000,
          quantity: 10,
        }
      )
    ).rejects.toMatchObject({ code: 'USE_GUIDE_EVENT_NOT_SOLD' });
    expect(mockPort.createTicketType).not.toHaveBeenCalled();
  });

  it('datas de venda do lote: o fim precisa vir depois do início; `null` tira a data', async () => {
    vi.mocked(mockPort.getTicketTypeById).mockResolvedValue(
      createMockTicketType({ salesStartsAt: '2026-12-10T12:00:00.000Z' })
    );
    await expect(
      services.types.updateTicketType({ uid: 'partner_1' }, 'tt_1', {
        salesEndsAt: '2026-12-09T12:00:00.000Z',
      })
    ).rejects.toThrow(/fim das vendas/);
    await services.types.updateTicketType({ uid: 'partner_1' }, 'tt_1', {
      salesStartsAt: null,
      salesEndsAt: '2026-12-09T12:00:00.000Z',
    });
    expect(mockPort.updateTicketType).toHaveBeenLastCalledWith('tt_1', {
      salesStartsAt: null,
      salesEndsAt: '2026-12-09T12:00:00.000Z',
    });
  });

  it('recusa a compra sem o aceite da versão atual dos termos (D15)', async () => {
    await expect(
      services.orders.createTicketOrder(
        { uid: 'buyer_1' },
        {
          occurrenceId: 'occ_1',
          items: [{ ticketTypeId: 'tt_1', quantity: 1 }],
          buyer: { name: 'Maria' },
          idempotencyKey: 'idem_terms_old',
          acceptedTermsVersion: '2020-01-01',
          locale: 'pt-BR',
        }
      )
    ).rejects.toThrow(/Aceite os termos/);
  });

  it('soma a taxa de serviço de cada ingresso, em centavos; o parceiro recebe o preço cheio (D57)', async () => {
    const res = await services.orders.createTicketOrder(
      { uid: 'buyer_1' },
      {
        occurrenceId: 'occ_1',
        items: [{ ticketTypeId: 'tt_1', quantity: 2 }],
        buyer: { name: 'Maria' },
        idempotencyKey: 'idem_12345678',
        acceptedTermsVersion: BUYER_TERMS_VERSION,
        locale: 'pt-BR',
      }
    );

    expect(res.order.subtotalMinor).toBe(10000);
    expect(res.order.platformFeeMinor).toBe(0);
    expect(res.order.serviceFeeMinor).toBe(1000);
    // A taxa de transação só existe depois de escolher como pagar.
    expect(res.order.paymentFeeMinor).toBe(0);
    expect(
      vi.mocked(mockPort.reserveInventoryAndCreateOrderAtomic).mock.calls[0]?.[0].termsAcceptance
    ).toMatchObject({ version: BUYER_TERMS_VERSION });
    expect(res.order.totalMinor).toBe(11000);
    expect(res.order.status).toBe('pending_payment');
  });

  it('cupom: desconto calculado no servidor, uso guardado antes do pedido e devolvido se o pedido falhar', async () => {
    const promo = { id: 'pc1', type: 'fixed', valueMinor: 2000 };
    vi.mocked(getPromoCodeForCheckoutUseCase).mockResolvedValue({
      promo: promo as never,
      optionIds: null,
    });
    vi.mocked(computePromoDiscount).mockReturnValue([[1000, 1000]]);
    vi.mocked(reservePromoUseUseCase).mockResolvedValue('red_1');
    const input = {
      occurrenceId: 'occ_1',
      items: [{ ticketTypeId: 'tt_1', quantity: 2 }],
      buyer: { name: 'Maria' },
      promoCode: 'verao10',
      idempotencyKey: 'idem_promo_1',
      acceptedTermsVersion: BUYER_TERMS_VERSION,
      locale: 'pt-BR' as const,
    };

    const res = await services.orders.createTicketOrder({ uid: 'buyer_1' }, input);
    expect(getPromoCodeForCheckoutUseCase).toHaveBeenCalledWith({
      code: 'verao10',
      target: { kind: 'event', id: 'evt_1' },
      buyerUid: 'buyer_1',
    });
    expect(res.order.discountMinor).toBe(2000);
    // Com o desconto, cada ingresso sai por R$ 40,00: taxa fixa de R$ 5,00.
    expect(res.order.serviceFeeMinor).toBe(1000);
    expect(reservePromoUseUseCase).toHaveBeenCalledWith('pc1', 'buyer_1');
    expect(
      vi.mocked(mockPort.reserveInventoryAndCreateOrderAtomic).mock.calls[0]?.[0]
    ).toMatchObject({ promoCodeId: 'pc1', promoRedemptionId: 'red_1' });

    vi.mocked(mockPort.reserveInventoryAndCreateOrderAtomic).mockRejectedValueOnce(
      new Error('esgotou')
    );
    await expect(
      services.orders.createTicketOrder(
        { uid: 'buyer_1' },
        { ...input, idempotencyKey: 'idem_promo_2' }
      )
    ).rejects.toThrow('esgotou');
    expect(releasePromoUseUseCase).toHaveBeenCalledWith('red_1');
  });

  it('conferir o cupom (D56): mesmo preço da compra, sem reservar ingresso nem gastar o cupom', async () => {
    vi.mocked(getPromoCodeForCheckoutUseCase).mockResolvedValue({
      promo: { id: 'pc1', code: 'VERAO10', type: 'percentage', percentage: 10 } as never,
      optionIds: null,
    });
    vi.mocked(computePromoDiscount).mockReturnValue([[500, 500]]);
    vi.mocked(reservePromoUseUseCase).mockClear();
    const input = { occurrenceId: 'occ_1', items: [{ ticketTypeId: 'tt_1', quantity: 2 }] };

    await expect(
      services.orders.quoteTicketOrder({ uid: 'buyer_1' }, { ...input, promoCode: 'verao10' })
    ).resolves.toEqual({
      subtotalMinor: 10000,
      discountMinor: 1000,
      serviceFeeMinor: 1000,
      totalMinor: 10000,
      promo: { code: 'VERAO10', percentage: 10 },
    });
    // Cupom que vale para o evento, mas não para os lotes escolhidos.
    vi.mocked(computePromoDiscount).mockReturnValue([[0, 0]]);
    await expect(
      services.orders.quoteTicketOrder({ uid: 'buyer_1' }, { ...input, promoCode: 'verao10' })
    ).resolves.toMatchObject({ discountMinor: 0, promo: null });
    expect(reservePromoUseUseCase).not.toHaveBeenCalled();
    expect(mockPort.reserveInventoryAndCreateOrderAtomic).not.toHaveBeenCalled();
  });

  it('a lista pública diz quem paga a taxa de serviço, para o app somar (D57)', async () => {
    vi.mocked(mockPort.listTicketTypesByOccurrenceId).mockResolvedValue([
      createMockTicketType(),
      createMockTicketType({ id: 'tt_free', kind: 'free', priceMinor: 0 }),
    ]);
    const types = await services.types.listPublicTicketTypesByOccurrence('occ_1');
    expect(types.map((type) => type.serviceFeeMode)).toEqual(['pass_to_buyer', 'pass_to_buyer']);
  });

  it('repetir a mesma tentativa devolve o pedido já criado, mesmo com o lote esgotado', async () => {
    vi.mocked(mockPort.getOrderByIdempotencyKey).mockResolvedValueOnce({
      id: 'ord_1',
      status: 'pending_payment',
    } as TicketOrder);
    vi.mocked(mockPort.listTicketTypesByOccurrenceId).mockResolvedValue([]);
    const res = await services.orders.createTicketOrder(
      { uid: 'buyer_1' },
      {
        occurrenceId: 'occ_1',
        items: [{ ticketTypeId: 'tt_1', quantity: 1 }],
        buyer: { name: 'Quem compra' },
        idempotencyKey: 'idem_igual',
        acceptedTermsVersion: BUYER_TERMS_VERSION,
        locale: 'pt-BR',
      }
    );
    expect(res).toMatchObject({ order: { id: 'ord_1' }, isIdempotentReplay: true });
    expect(mockPort.reserveInventoryAndCreateOrderAtomic).not.toHaveBeenCalled();
  });

  it('dois toques ao mesmo tempo com cupom: o uso do segundo volta', async () => {
    vi.mocked(mockPort.reserveInventoryAndCreateOrderAtomic).mockResolvedValueOnce({
      order: { id: 'ord_1', totalMinor: 0, status: 'pending_payment' } as TicketOrder,
      items: [],
      reservations: [],
      issuedTickets: [],
      isIdempotentReplay: true,
    });
    vi.mocked(getPromoCodeForCheckoutUseCase).mockResolvedValueOnce({
      promo: { id: 'pc1', type: 'fixed', valueMinor: 2000 } as never,
      optionIds: null,
    });
    vi.mocked(computePromoDiscount).mockReturnValueOnce([[1000, 1000]]);
    vi.mocked(reservePromoUseUseCase).mockResolvedValueOnce('red_segundo');
    vi.mocked(releasePromoUseUseCase).mockClear();
    await services.orders.createTicketOrder(
      { uid: 'buyer_1' },
      {
        occurrenceId: 'occ_1',
        items: [{ ticketTypeId: 'tt_1', quantity: 2 }],
        buyer: { name: 'Quem compra' },
        promoCode: 'verao10',
        idempotencyKey: 'idem_dois_toques',
        acceptedTermsVersion: BUYER_TERMS_VERSION,
        locale: 'pt-BR',
      }
    );
    expect(releasePromoUseUseCase).toHaveBeenCalledWith('red_segundo');
  });

  it('a carteira diz até quando cada ingresso pode ser transferido (D54)', async () => {
    const ticket = (id: string, over: object = {}) => ({
      id,
      occurrenceId: 'occ_1',
      status: 'issued',
      eventSnapshot: { startsAt: '2026-12-20T20:00:00.000Z' },
      ...over,
    });
    vi.mocked(mockPort.listTicketsByOwnerUserId).mockResolvedValueOnce([
      ticket('t1'),
      ticket('t2'),
      ticket('used', { status: 'checked_in' }),
      ticket('past', {
        occurrenceId: 'occ_0',
        eventSnapshot: { startsAt: '2026-11-20T20:00:00.000Z' },
      }),
    ] as never);
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
      startsAt: '2026-12-20T20:00:00.000Z',
      salesEndsAt: '2026-12-20T19:00:00.000Z',
    } as never);
    const wallet = await services.orders.listUserTickets({ uid: 'buyer' } as never);
    expect(wallet.map((item) => [item.id, item.transferUntil])).toEqual([
      ['t1', '2026-12-20T19:00:00.000Z'],
      ['t2', '2026-12-20T19:00:00.000Z'],
      ['used', null],
      ['past', null],
    ]);
    // Uma leitura por data, e nenhuma para o que já passou.
    expect(getEventOccurrenceByIdUseCase).toHaveBeenCalledTimes(1);
  });

  it('pedido que expira sem pagar devolve o uso do cupom', async () => {
    vi.mocked(mockPort.listExpiredPendingOrders).mockResolvedValue([{ id: 'o1' } as never]);
    vi.mocked(mockPort.expireOrderAndReleaseInventoryAtomic).mockResolvedValue({
      order: { id: 'o1', promoRedemptionId: 'red_9' } as never,
      releasedQuantity: 2,
      alreadyReleased: false,
    });
    await services.orders.expireAllOverdueOrders();
    expect(releasePromoUseUseCase).toHaveBeenCalledWith('red_9');
  });

  it('validates verified attendance for review only when ticket is checked_in and occurrence completed', async () => {
    vi.mocked(mockPort.getTicketById).mockResolvedValueOnce({
      id: 'tkt_1',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ticketTypeId: 'tt_1',
      ownerUserId: 'buyer_1',
      purchaseCode: 'UG-7K4M-9XWR',
      position: 1,
      purchaseSize: 1,
      holderName: 'Maria',
      qrTokenHash: 'hash_123',
      qrVersion: 1,
      status: 'checked_in',
      issuedAt: '2026-10-01T10:00:00.000Z',
      checkedInAt: '2026-12-20T21:00:00.000Z',
    });

    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValueOnce({
      id: 'occ_1',
      eventListingId: 'evt_1',
      startsAt: '2025-01-01T20:00:00.000Z',
      endsAt: '2025-01-02T02:00:00.000Z',
      status: 'completed',
      capacity: 100,
      createdAt: '2025-01-01T10:00:00.000Z',
      updatedAt: '2025-01-02T02:00:00.000Z',
    });

    const verified = await services.reports.getVerifiedAttendanceForReview({
      userId: 'buyer_1',
      occurrenceId: 'occ_1',
      ticketId: 'tkt_1',
    });

    expect(verified.eligible).toBe(true);
    expect(verified.eventListingId).toBe('evt_1');
  });

  it('rejects verified attendance when ticket is refunded or not checked in', async () => {
    vi.mocked(mockPort.getTicketById).mockResolvedValueOnce({
      id: 'tkt_ref',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ticketTypeId: 'tt_1',
      ownerUserId: 'buyer_1',
      purchaseCode: 'UG-7K4M-9XWR',
      position: 1,
      purchaseSize: 1,
      holderName: 'Maria',
      qrTokenHash: 'hash_ref',
      qrVersion: 1,
      status: 'refunded',
      issuedAt: '2026-10-01T10:00:00.000Z',
    });

    await expect(
      services.reports.getVerifiedAttendanceForReview({
        userId: 'buyer_1',
        occurrenceId: 'occ_1',
        ticketId: 'tkt_ref',
      })
    ).rejects.toThrow();
  });

  it('issues free tickets immediately without payment provider when totalMinor is 0', async () => {
    vi.mocked(mockPort.listTicketTypesByOccurrenceId).mockResolvedValueOnce([
      createMockTicketType({ id: 'tt_free', kind: 'free', priceMinor: 0 }),
    ]);

    const res = await services.orders.createTicketOrder(
      { uid: 'buyer_free' },
      {
        occurrenceId: 'occ_1',
        items: [{ ticketTypeId: 'tt_free', quantity: 2 }],
        buyer: { name: 'João' },
        idempotencyKey: 'idem_free_1',
        acceptedTermsVersion: BUYER_TERMS_VERSION,
        locale: 'pt-BR',
      }
    );

    expect(res.order.totalMinor).toBe(0);
    expect(res.order.status).toBe('paid');
    expect(mockPort.reserveInventoryAndCreateOrderAtomic).toHaveBeenCalledWith(
      expect.objectContaining({
        issueImmediately: true,
        totalMinor: 0,
      })
    );
  });

  it('rejects order when requested quantity exceeds occurrence global capacity', async () => {
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValueOnce({
      id: 'occ_1',
      eventListingId: 'evt_1',
      startsAt: '2026-12-20T20:00:00.000Z',
      endsAt: '2026-12-21T02:00:00.000Z',
      status: 'scheduled',
      capacity: 8,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    });

    vi.mocked(mockPort.listTicketTypesByOccurrenceId).mockResolvedValueOnce([
      createMockTicketType({ id: 'tt_a', quantity: 5, soldCount: 4 }),
      createMockTicketType({ id: 'tt_b', quantity: 5, soldCount: 3 }),
    ]);

    await expect(
      services.orders.createTicketOrder(
        { uid: 'buyer_1' },
        {
          occurrenceId: 'occ_1',
          items: [{ ticketTypeId: 'tt_b', quantity: 2 }],
          buyer: { name: 'Pedro' },
          idempotencyKey: 'idem_cap_exceed',
          acceptedTermsVersion: BUYER_TERMS_VERSION,
          locale: 'pt-BR',
        }
      )
    ).rejects.toMatchObject({ code: 'NOT_ENOUGH_TICKETS' });
  });

  it('enforces buyer ownership on getTicketOrder and denies cross-user access', async () => {
    vi.mocked(mockPort.getOrderById).mockResolvedValueOnce({
      id: 'ord_secret',
      buyerId: 'user_b',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      status: 'paid',
      currency: 'BRL',
      subtotalMinor: 5000,
      discountMinor: 0,
      platformFeeMinor: 500,
      paymentFeeMinor: 0,
      serviceFeeMinor: 0,
      totalMinor: 5000,
      locale: 'pt-BR',
      code: 'UG-7K4M-9XWR',
      ticketCount: 1,
      buyerSnapshot: { name: 'User B' },
      salesPolicySnapshot: {
        cancellationPolicy: 'flexible',
        serviceFeeMode: 'pass_to_buyer',
        allowTicketTransfer: true,
      },
      idempotencyKey: 'idem_b',
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    });

    await expect(
      services.orders.getOrderForUser({ uid: 'user_a' }, 'ord_secret')
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('denies partner A from viewing sales analytics or checking in tickets of partner B event', async () => {
    await expect(
      services.reports.getEventSalesAnalytics({ uid: 'partner_other', admin: false }, 'evt_1')
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });

    await expect(
      services.checkIn.checkInTicket(
        { uid: 'partner_other', admin: false },
        { occurrenceId: 'occ_1', ticketId: 'tkt_1' }
      )
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('allows admin to view sales analytics without changing event ownerId', async () => {
    const analytics = await services.reports.getEventSalesAnalytics(
      { uid: 'admin_1', admin: true },
      'evt_1'
    );
    expect(analytics.grossSalesMinor).toBe(0);
  });

  it('valor líquido do parceiro não conta as taxas do comprador, nem na venda nem no reembolso (D57)', async () => {
    const paid = {
      id: 'ord_paid',
      status: 'paid',
      subtotalMinor: 20_000,
      discountMinor: 2_000,
      platformFeeMinor: 0,
      serviceFeeMinor: 1_800,
      paymentFeeMinor: 239,
      totalMinor: 20_039,
    } as TicketOrder;
    vi.mocked(mockPort.listOrdersByEventListingId).mockResolvedValueOnce([
      paid,
      { ...paid, id: 'ord_refunded', status: 'refunded' },
    ]);
    vi.mocked(mockPort.listRefundsByEventListingId).mockResolvedValueOnce([
      {
        id: 'ref_1',
        orderId: 'ord_refunded',
        status: 'approved',
        amountMinor: 20_039,
        buyerFeesMinor: 2_039,
      } as Refund,
    ]);
    const analytics = await services.reports.getEventSalesAnalytics(
      { uid: 'admin_1', admin: true },
      'evt_1'
    );
    expect(analytics).toMatchObject({
      grossSalesMinor: 40_000,
      discountsMinor: 4_000,
      platformFeesMinor: 0,
      refundsMinor: 18_000,
      netSalesMinor: 18_000,
    });
  });

  it('transfers ticket atomically and invalidates previous holder ticket', async () => {
    vi.mocked(mockPort.getTicketById).mockResolvedValueOnce({
      id: 'tkt_orig',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ticketTypeId: 'tt_1',
      ownerUserId: 'user_from',
      purchaseCode: 'UG-7K4M-9XWR',
      position: 1,
      purchaseSize: 1,
      holderName: 'User From',
      qrTokenHash: 'old_hash',
      qrVersion: 1,
      status: 'issued',
      issuedAt: '2026-10-01T10:00:00.000Z',
    });

    vi.mocked(mockPort.transferTicketAtomic).mockResolvedValueOnce({
      transfer: {
        id: 'tr_1',
        ticketId: 'tkt_orig',
        fromUserId: 'user_from',
        toUserId: 'user_to',
        status: 'completed',
        expiresAt: '2026-10-06T00:00:00.000Z',
        createdAt: '2026-10-05T00:00:00.000Z',
        completedAt: '2026-10-05T00:00:00.000Z',
      },
      oldTicket: {
        id: 'tkt_orig',
        orderId: 'ord_1',
        eventListingId: 'evt_1',
        occurrenceId: 'occ_1',
        ticketTypeId: 'tt_1',
        ownerUserId: 'user_from',
        purchaseCode: 'UG-7K4M-9XWR',
        position: 1,
        purchaseSize: 1,
        holderName: 'User From',
        qrTokenHash: 'old_hash',
        qrVersion: 1,
        status: 'transferred',
        issuedAt: '2026-10-01T10:00:00.000Z',
      },
      newTicket: {
        id: 'tkt_new',
        orderId: 'ord_1',
        eventListingId: 'evt_1',
        occurrenceId: 'occ_1',
        ticketTypeId: 'tt_1',
        ownerUserId: 'user_to',
        purchaseCode: 'UG-7K4M-9XWR',
        position: 1,
        purchaseSize: 1,
        holderName: 'User To',
        qrTokenHash: 'new_hash',
        qrVersion: 2,
        status: 'issued',
        issuedAt: '2026-10-05T00:00:00.000Z',
      },
    });

    const res = await services.holders.transferTicket(
      { uid: 'user_from' },
      {
        ticketId: 'tkt_orig',
        recipientName: 'User To',
        toUserId: 'user_to',
      }
    );

    expect(res.oldTicket.status).toBe('transferred');
    expect(res.newTicket.status).toBe('issued');
    expect(res.newTicket.qrTokenHash).not.toBe(res.oldTicket.qrTokenHash);
  });

  it('ingresso recebido só volta para quem comprou (D21)', async () => {
    const received = {
      id: 'tkt_recv',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ticketTypeId: 'tt_1',
      ownerUserId: 'user_to',
      purchaseCode: 'UG-7K4M-9XWR',
      position: 1,
      purchaseSize: 1,
      holderName: 'User To',
      qrTokenHash: 'h',
      qrVersion: 2,
      status: 'issued' as const,
      issuedAt: '2026-10-05T00:00:00.000Z',
    };
    const order = {
      id: 'ord_1',
      buyerId: 'user_buyer',
      code: 'UG-7K4M-9XWR',
      ticketCount: 1,
      buyerSnapshot: { name: 'Buyer' },
      salesPolicySnapshot: { allowTicketTransfer: true },
    };
    vi.mocked(mockPort.getTicketById).mockResolvedValue(received);
    vi.mocked(mockPort.getOrderById).mockResolvedValue(order as never);
    vi.mocked(mockPort.transferTicketAtomic).mockResolvedValue({
      oldTicket: { ...received, status: 'transferred' },
      newTicket: { ...received, id: 'tkt_back', ownerUserId: 'user_buyer' },
    } as never);

    await expect(
      services.holders.transferTicket(
        { uid: 'user_to' },
        { ticketId: 'tkt_recv', toUserId: 'user_x' }
      )
    ).rejects.toMatchObject({ code: 'TRANSFER_ONLY_TO_BUYER' });

    await services.holders.transferTicket(
      { uid: 'user_to' },
      { ticketId: 'tkt_recv', returnToBuyer: true }
    );
    expect(mockPort.transferTicketAtomic).toHaveBeenLastCalledWith(
      expect.objectContaining({ toUserId: 'user_buyer' })
    );
    expect(vi.mocked(mockPort.transferTicketAtomic).mock.lastCall?.[0]).not.toHaveProperty(
      'receivedFrom'
    );
  });

  it('quem comprou não usa "devolver": transfere para quem quiser', async () => {
    vi.mocked(mockPort.getTicketById).mockResolvedValue({
      id: 'tkt_own',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ticketTypeId: 'tt_1',
      ownerUserId: 'user_buyer',
      purchaseCode: 'UG-7K4M-9XWR',
      position: 1,
      purchaseSize: 1,
      holderName: 'Buyer',
      qrTokenHash: 'h',
      qrVersion: 1,
      status: 'issued',
      issuedAt: '2026-10-05T00:00:00.000Z',
    });
    vi.mocked(mockPort.getOrderById).mockResolvedValue({
      id: 'ord_1',
      buyerId: 'user_buyer',
      code: 'UG-7K4M-9XWR',
      ticketCount: 1,
      buyerSnapshot: { name: 'Buyer' },
      salesPolicySnapshot: { allowTicketTransfer: true },
    } as never);
    await expect(
      services.holders.transferTicket(
        { uid: 'user_buyer' },
        { ticketId: 'tkt_own', returnToBuyer: true }
      )
    ).rejects.toMatchObject({ code: 'TRANSFER_NOT_RECEIVED' });
  });

  it('devolução pedida pela equipe (D54): vale até o evento começar, mesmo com a transferência fechada', async () => {
    const received = {
      id: 'tkt_recv',
      orderId: 'ord_1',
      eventListingId: 'evt_1',
      occurrenceId: 'occ_1',
      ownerUserId: 'user_to',
      holderName: 'User To',
      status: 'issued',
    };
    vi.mocked(mockPort.getTicketById).mockResolvedValue(received as never);
    vi.mocked(mockPort.getOrderById).mockResolvedValue({
      id: 'ord_1',
      buyerId: 'user_buyer',
      buyerSnapshot: { name: 'Buyer' },
      salesPolicySnapshot: { allowTicketTransfer: false },
    } as never);
    vi.mocked(mockPort.transferTicketAtomic).mockResolvedValue({
      oldTicket: { ...received, status: 'transferred' },
      newTicket: { ...received, id: 'tkt_back', ownerUserId: 'user_buyer' },
    } as never);
    const occurrence = (startsInMs: number) =>
      vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValueOnce({
        id: 'occ_1',
        status: 'scheduled',
        startsAt: new Date(Date.now() + startsInMs).toISOString(),
      } as never);
    const ask = { ticketId: 'tkt_recv', actorUid: 'user_to', actorType: 'user' as const };

    occurrence(10 * 60_000);
    await expect(services.holders.returnRequestedTicket(ask)).resolves.toMatchObject({
      newTicket: { ownerUserId: 'user_buyer' },
      previousOwnerUid: 'user_to',
    });
    // Ingresso que não é de quem pede responde como se não existisse.
    await expect(
      services.holders.returnRequestedTicket({ ...ask, actorUid: 'user_x' })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    occurrence(-60_000);
    await expect(services.holders.returnRequestedTicket(ask)).rejects.toMatchObject({
      code: 'TRANSFER_EVENT_CLOSED',
    });
  });
});
