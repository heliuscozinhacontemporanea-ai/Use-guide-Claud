import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/bookings', async () => {
  const { BookingDomainError } = await import('../../../domain/bookings/errors/bookingDomainError');
  return {
    bookingServiceEndsAt: (await import('../../../domain/bookings/utils/serviceTime'))
      .bookingServiceEndsAt,
    BookingDomainError,
    createPendingBookingUseCase: vi.fn(),
    expireOverdueBookingUseCase: vi.fn(),
    getBookingForActorUseCase: vi.fn(),
    registerBookingPaymentUseCase: vi.fn().mockResolvedValue(undefined),
    cancelPendingBookingUseCase: vi.fn().mockResolvedValue({}),
    requestCancellationByBuyerUseCase: vi.fn(),
    cancelSlotByPartnerUseCase: vi.fn(),
    cancelBookingForCanceledSlotUseCase: vi.fn(),
    rescheduleSlotByPartnerUseCase: vi.fn(),
  };
});
vi.mock('../refunds/recoverBookingRefundApplicationUseCase', async (original) => ({
  ...(await original<typeof import('../refunds/recoverBookingRefundApplicationUseCase')>()),
  recoverBookingRefundApplicationUseCase: vi.fn(),
}));
vi.mock('../refunds/refundRecoveryStarted', () => ({
  refundRecoveryStarted: vi.fn().mockResolvedValue(false),
}));
vi.mock('../../../domain/insights', () => ({
  recordPurchaseStepUseCase: vi.fn().mockResolvedValue(true),
}));
vi.mock('../../../domain/notifications', () => ({
  scheduleReminderPushUseCase: vi.fn().mockResolvedValue(true),
  createNotificationUseCase: vi.fn().mockResolvedValue(undefined),
  enqueuePurchaseEmailUseCase: vi.fn().mockResolvedValue(true),
  purchaseEmailId: (...parts: unknown[]) => JSON.stringify(parts),
}));
vi.mock('../../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  paymentMethodsForService: () => ['pix', 'card'],
  createMarketplacePaymentIntentUseCase: vi.fn(),
  getSellerIdentityUseCase: vi.fn().mockResolvedValue({ ownerUid: 'p1', legalName: null }),
  processProviderRefundUseCase: vi.fn().mockResolvedValue({}),
  releasePayoutHoldUseCase: vi.fn().mockResolvedValue(null),
  reschedulePayoutUseCase: vi.fn().mockResolvedValue(null),
}));
vi.mock('../payouts/chargeCancellationPenaltyApplicationUseCase', () => ({
  chargeCancellationPenaltyApplicationUseCase: vi.fn().mockResolvedValue(0),
}));
vi.mock('../isPartnerSuspended', () => ({ isPartnerSuspended: vi.fn().mockResolvedValue(false) }));
vi.mock('../../../domain/partners', () => ({
  assertListingCanSellUseCase: vi.fn(),
  getOwnerSalesDocumentUseCase: vi.fn().mockResolvedValue('12345678000190'),
}));

import {
  cancelBookingForCanceledSlotUseCase,
  cancelPendingBookingUseCase,
  cancelSlotByPartnerUseCase,
  createPendingBookingUseCase,
  getBookingForActorUseCase,
  registerBookingPaymentUseCase,
  requestCancellationByBuyerUseCase,
  rescheduleSlotByPartnerUseCase,
} from '../../../domain/bookings';
import { recordPurchaseStepUseCase } from '../../../domain/insights';
import {
  createNotificationUseCase,
  enqueuePurchaseEmailUseCase,
  scheduleReminderPushUseCase,
} from '../../../domain/notifications';
import { assertListingCanSellUseCase } from '../../../domain/partners';
import {
  createMarketplacePaymentIntentUseCase,
  processProviderRefundUseCase,
  reschedulePayoutUseCase,
} from '../../../domain/payment';
import { FEE_ENV } from '../../../test/fees';
import { isPartnerSuspended } from '../isPartnerSuspended';
import { chargeCancellationPenaltyApplicationUseCase } from '../payouts/chargeCancellationPenaltyApplicationUseCase';
import { recoverBookingRefundApplicationUseCase } from '../refunds/recoverBookingRefundApplicationUseCase';
import { refundRecoveryStarted } from '../refunds/refundRecoveryStarted';
import { cancelBookingByBuyerApplicationUseCase } from './cancelBookingByBuyerApplicationUseCase';
import { cancelSlotByPartnerApplicationUseCase } from './cancelSlotByPartnerApplicationUseCase';
import { createBookingApplicationUseCase } from './createBookingApplicationUseCase';
import { rescheduleSlotByPartnerApplicationUseCase } from './rescheduleSlotByPartnerApplicationUseCase';
import { resumeBookingPaymentApplicationUseCase } from './resumeBookingPaymentApplicationUseCase';

const BOOKING = {
  id: 'bk_1',
  status: 'pending_payment',
  sellerPartnerId: 'p1',
  totalMinor: 23000,
  platformFeeMinor: 0,
  serviceFeeMinor: 3000,
  paymentFeeMinor: 0,
  discountMinor: 0,
  expiresAt: '2099-11-01T12:15:00.000Z',
  paymentIntentId: 'pi_1',
  kind: 'tour',
  participantsCount: 2,
  subtotalMinor: 20000,
  createdAt: '2026-10-28T12:00:00.000Z',
  lines: [
    {
      priceOptionId: 'adult',
      label: { 'pt-BR': 'Adulto' },
      quantity: 2,
      unitAmountMinor: 10000,
    },
  ],
  offerSnapshot: {
    title: 'Passeio',
    businessName: 'Jeri Tur',
    startsAt: '2026-11-20T11:00:00.000Z',
    durationMinutes: 240,
    cancellationPolicy: 'moderate',
    sellingUnit: 'person',
  },
};
const INPUT = {
  offerId: 'offer-1',
  slotId: 'slot-1',
  lines: [{ priceOptionId: 'adult', quantity: 2 }],
  participants: [],
  idempotencyKey: 'key-12345',
  locale: 'pt-BR' as const,
  acceptedTermsVersion: '2026-10-25',
};
const BUYER = { uid: 'buyer-1', admin: false, emailVerified: true };

beforeEach(() => {
  for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
});

describe('createBookingApplicationUseCase', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assertListingCanSellUseCase).mockResolvedValue({ accountKey: 'key-cnpj-1' });
  });

  it('e-mail não verificado → EMAIL_NOT_VERIFIED, sem reservar vaga', async () => {
    await expect(
      createBookingApplicationUseCase({ ...BUYER, emailVerified: false }, INPUT)
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED', statusCode: 403 });
    expect(createPendingBookingUseCase).not.toHaveBeenCalled();
  });

  it('cria o pagamento com chave idempotente derivada da reserva', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue(BOOKING as never);
    vi.mocked(createMarketplacePaymentIntentUseCase).mockResolvedValue({
      clientSecret: 'secret',
    } as never);
    const result = await createBookingApplicationUseCase(BUYER, INPUT);
    expect(createMarketplacePaymentIntentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceType: 'booking',
        referenceId: 'bk_1',
        sellerPartnerId: 'p1',
        sellerAccountKey: 'key-cnpj-1',
        totalMinor: 23000,
        platformFeeMinor: 3000,
        idempotencyKey: 'pi_booking_bk_1',
      })
    );
    expect(result).toEqual({
      bookingId: 'bk_1',
      status: 'pending_payment',
      totalMinor: 23000,
      expiresAt: '2099-11-01T12:15:00.000Z',
      // Resumo da tela de pagar (D56); sem razão social no Stripe, aparece o nome do estabelecimento.
      checkout: expect.objectContaining({
        title: 'Passeio',
        startsAt: '2026-11-20T11:00:00.000Z',
        endsAt: '2026-11-20T15:00:00.000Z',
        unit: 'person',
        quantity: 2,
        lines: [{ label: { 'pt-BR': 'Adulto' }, quantity: 2, unitAmountMinor: 10000 }],
        serviceFeeMinor: 3000,
        totalMinor: 23000,
        quotes: {
          pix: { transactionFeeMinor: 277, totalMinor: 23277 },
          card: { transactionFeeMinor: 997, totalMinor: 23997 },
        },
        seller: { name: 'Jeri Tur', cnpj: '12345678000190' },
      }),
    });
  });

  it('a cobrança leva o prazo da reserva e é guardada nela antes de o app poder pagar (D52)', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue(BOOKING as never);
    vi.mocked(createMarketplacePaymentIntentUseCase).mockResolvedValue({
      clientSecret: 'secret',
      paymentIntentId: 'pi_9',
    } as never);
    await createBookingApplicationUseCase(BUYER, INPUT);
    expect(createMarketplacePaymentIntentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ payBy: BOOKING.expiresAt })
    );
    expect(registerBookingPaymentUseCase).toHaveBeenCalledWith('bk_1', 'pi_9');
  });

  it('conta reservou e abriu o pagamento, e marca o aviso único (D56)', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue({
      ...BOOKING,
      guideItemId: 'item-1',
      paymentIntentId: undefined,
    } as never);
    vi.mocked(createMarketplacePaymentIntentUseCase).mockResolvedValue({
      clientSecret: 'secret',
      paymentIntentId: 'pi_9',
    } as never);
    await createBookingApplicationUseCase(BUYER, INPUT);
    expect(vi.mocked(recordPurchaseStepUseCase).mock.calls.map(([input]) => input)).toEqual([
      expect.objectContaining({ itemId: 'item-1', step: 'purchase_reserved' }),
      expect.objectContaining({ itemId: 'item-1', step: 'purchase_payment_opened' }),
    ]);
    expect(scheduleReminderPushUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ link: { screen: 'purchases', id: 'booking:bk_1' } }),
      new Date('2099-11-01T12:10:00.000Z')
    );
  });

  it('tentar de novo: a mesma reserva e a mesma cobrança, só para quem comprou', async () => {
    vi.mocked(getBookingForActorUseCase).mockResolvedValue({
      booking: { ...BOOKING, buyerId: 'buyer-1' },
    } as never);
    vi.mocked(createMarketplacePaymentIntentUseCase).mockResolvedValue({
      clientSecret: 'secret',
      paymentIntentId: 'pi_1',
    } as never);
    await expect(resumeBookingPaymentApplicationUseCase(BUYER, 'bk_1')).resolves.toMatchObject({
      bookingId: 'bk_1',
      totalMinor: 23000,
    });
    expect(createMarketplacePaymentIntentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: 'pi_booking_bk_1' })
    );
    vi.mocked(createMarketplacePaymentIntentUseCase).mockClear();
    await expect(
      resumeBookingPaymentApplicationUseCase({ uid: 'p1', admin: false }, 'bk_1')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(createMarketplacePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it.each([
    ['com o prazo vencido', { expiresAt: '2020-01-01T00:00:00.000Z' }],
    ['já expirada', { status: 'expired' }],
    ['cancelada', { status: 'canceled' }],
  ])('reserva %s não abre pagamento de novo', async (_name, over) => {
    vi.mocked(getBookingForActorUseCase).mockResolvedValue({
      booking: { ...BOOKING, buyerId: 'buyer-1', ...over },
    } as never);
    await expect(resumeBookingPaymentApplicationUseCase(BUYER, 'bk_1')).rejects.toMatchObject({
      code: 'PAYMENT_WINDOW_CLOSED',
    });
    expect(createMarketplacePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it('falha ao criar o pagamento libera a vaga e repassa o erro', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue(BOOKING as never);
    vi.mocked(createMarketplacePaymentIntentUseCase).mockRejectedValue(new Error('stripe down'));
    await expect(createBookingApplicationUseCase(BUYER, INPUT)).rejects.toThrow('stripe down');
    expect(cancelPendingBookingUseCase).toHaveBeenCalledWith('bk_1', 'payment_init_failed');
  });

  it('parceiro suspenso: não cria pagamento e libera a vaga', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue(BOOKING as never);
    vi.mocked(isPartnerSuspended).mockResolvedValueOnce(true);
    await expect(createBookingApplicationUseCase(BUYER, INPUT)).rejects.toMatchObject({
      code: 'PARTNER_SUSPENDED',
    });
    expect(createMarketplacePaymentIntentUseCase).not.toHaveBeenCalled();
    expect(cancelPendingBookingUseCase).toHaveBeenCalledWith('bk_1', 'payment_init_failed');
  });

  it('estabelecimento sem verificação: não cria pagamento e libera a vaga (D12)', async () => {
    vi.mocked(createPendingBookingUseCase).mockResolvedValue(BOOKING as never);
    vi.mocked(assertListingCanSellUseCase).mockRejectedValueOnce(
      Object.assign(new Error('não verificado'), { code: 'LISTING_NOT_VERIFIED' })
    );
    await expect(createBookingApplicationUseCase(BUYER, INPUT)).rejects.toMatchObject({
      code: 'LISTING_NOT_VERIFIED',
    });
    expect(createMarketplacePaymentIntentUseCase).not.toHaveBeenCalled();
    expect(cancelPendingBookingUseCase).toHaveBeenCalledWith('bk_1', 'payment_init_failed');
  });
});

describe('cancelBookingByBuyerApplicationUseCase', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reembolsa do saldo da plataforma, sem reverter transferência (D14)', async () => {
    vi.mocked(requestCancellationByBuyerUseCase).mockResolvedValue({
      booking: { ...BOOKING, status: 'canceled' },
      refundPercent: 100,
      refundAmountMinor: 20000,
    } as never);
    await cancelBookingByBuyerApplicationUseCase({ uid: 'buyer-1', admin: false }, 'bk_1', '');
    expect(processProviderRefundUseCase).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      amountMinor: 20000,
      idempotencyKey: 'refund_booking_bk_1',
      metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
    });
  });

  it('50% devolve só a metade', async () => {
    vi.mocked(requestCancellationByBuyerUseCase).mockResolvedValue({
      booking: { ...BOOKING, status: 'canceled' },
      refundPercent: 50,
      refundAmountMinor: 10000,
    } as never);
    await cancelBookingByBuyerApplicationUseCase({ uid: 'buyer-1', admin: false }, 'bk_1', '');
    expect(processProviderRefundUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 10000 })
    );
  });

  const canceledByBuyer = () => {
    vi.mocked(requestCancellationByBuyerUseCase).mockResolvedValue({
      booking: { ...BOOKING, status: 'canceled' },
      refundPercent: 100,
      refundAmountMinor: 20000,
    } as never);
    return cancelBookingByBuyerApplicationUseCase({ uid: 'buyer-1', admin: false }, 'bk_1', '');
  };

  it('sem resposta do Stripe a reserva segue cancelada e a equipe termina (D56)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(processProviderRefundUseCase).mockRejectedValueOnce(new Error('stripe down'));
    await canceledByBuyer();
    expect(recoverBookingRefundApplicationUseCase).toHaveBeenCalledWith(
      'bk_1',
      expect.objectContaining({ cause: 'provider', providerRefundId: null })
    );
  });

  it('já com o Financeiro, repetir não pede outro reembolso', async () => {
    vi.mocked(refundRecoveryStarted).mockResolvedValueOnce(true);
    await canceledByBuyer();
    expect(processProviderRefundUseCase).not.toHaveBeenCalled();
  });
});

describe('cancelSlotByPartnerApplicationUseCase', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reembolsa por inteiro as reservas pagas; a que o Stripe não aceitou vai para a equipe', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(cancelSlotByPartnerUseCase).mockResolvedValue([
      { id: 'bk_1', buyerId: 'ana', status: 'confirmed', offerSnapshot: { title: 'Passeio' } },
      {
        id: 'bk_2',
        buyerId: 'bia',
        status: 'pending_payment',
        offerSnapshot: { title: 'Passeio' },
      },
      { id: 'bk_3', buyerId: 'caio', status: 'confirmed', offerSnapshot: { title: 'Passeio' } },
    ] as never);
    vi.mocked(cancelBookingForCanceledSlotUseCase)
      .mockResolvedValueOnce({
        id: 'bk_1',
        buyerId: 'ana',
        paymentIntentId: 'pi_1',
        cancellation: { refundAmountMinor: 20000 },
      } as never)
      .mockResolvedValueOnce({ id: 'bk_2', cancellation: { refundAmountMinor: 0 } } as never)
      .mockResolvedValueOnce({
        id: 'bk_3',
        paymentIntentId: 'pi_3',
        cancellation: { refundAmountMinor: 5000 },
      } as never);
    vi.mocked(processProviderRefundUseCase)
      .mockResolvedValueOnce({} as never)
      .mockRejectedValueOnce(new Error('stripe down'));
    const result = await cancelSlotByPartnerApplicationUseCase(
      { uid: 'p1', admin: false },
      'offer-1',
      'slot-1'
    );
    expect(result).toEqual({ canceledBookings: 3, refundsRequested: 2, failedRefunds: 0 });
    expect(recoverBookingRefundApplicationUseCase).toHaveBeenCalledWith(
      'bk_3',
      expect.objectContaining({ cause: 'provider' })
    );
    expect(processProviderRefundUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentIntentId: 'pi_1',
        idempotencyKey: 'refund_slot_bk_1',
      })
    );
    expect(chargeCancellationPenaltyApplicationUseCase).toHaveBeenCalledWith({
      referenceType: 'booking_slot',
      referenceId: 'slot-1',
      sales: [
        { referenceType: 'booking', referenceId: 'bk_1' },
        { referenceType: 'booking', referenceId: 'bk_3' },
      ],
    });
    // B13: só quem tinha pagado é avisado, com o valor que volta.
    const notices = vi.mocked(createNotificationUseCase).mock.calls.map(([notice]) => notice);
    expect(notices).toMatchObject([
      { recipientUid: 'ana', type: 'booking_canceled', params: { amountMinor: 20000 } },
      { recipientUid: 'caio', type: 'booking_canceled', params: { amountMinor: 5000 } },
    ]);
    expect(enqueuePurchaseEmailUseCase).toHaveBeenCalledTimes(2);
    expect(enqueuePurchaseEmailUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'purchase_canceled',
        recipientUid: 'ana',
        dateCanceled: true,
      })
    );
  });

  it('admin cancelando não gera multa automática', async () => {
    vi.mocked(cancelSlotByPartnerUseCase).mockResolvedValue([
      { id: 'bk_1', status: 'confirmed' },
    ] as never);
    vi.mocked(cancelBookingForCanceledSlotUseCase).mockResolvedValueOnce({
      id: 'bk_1',
      cancellation: { refundAmountMinor: 0 },
    } as never);
    await cancelSlotByPartnerApplicationUseCase({ uid: 'a1', admin: true }, 'offer-1', 'slot-1');
    expect(chargeCancellationPenaltyApplicationUseCase).not.toHaveBeenCalled();
  });
});

describe('rescheduleSlotByPartnerApplicationUseCase (D16 4A)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('o repasse das reservas pagas acompanha a nova data, sem multa', async () => {
    vi.mocked(rescheduleSlotByPartnerUseCase).mockResolvedValue([
      {
        id: 'bk_1',
        buyerId: 'ana',
        status: 'confirmed',
        offerSnapshot: {
          title: 'Passeio',
          startsAt: '2026-11-12T11:00:00.000Z',
          durationMinutes: 120,
        },
      },
      { id: 'bk_2', status: 'pending_payment', offerSnapshot: { startsAt: 'x' } },
    ] as never);
    const result = await rescheduleSlotByPartnerApplicationUseCase(
      { uid: 'p1', admin: false },
      'offer-1',
      'slot-1',
      { startsAt: '2026-11-12T11:00:00.000Z', reason: 'Mar agitado' }
    );
    expect(result).toEqual({ rescheduledBookings: 2 });
    expect(reschedulePayoutUseCase).toHaveBeenCalledTimes(1);
    expect(reschedulePayoutUseCase).toHaveBeenCalledWith('booking', 'bk_1', {
      startsAt: '2026-11-12T11:00:00.000Z',
      endsAt: '2026-11-12T13:00:00.000Z',
    });
    expect(chargeCancellationPenaltyApplicationUseCase).not.toHaveBeenCalled();
    // B13: quem pagou recebe a nova data no app e por e-mail.
    expect(createNotificationUseCase).toHaveBeenCalledTimes(1);
    expect(createNotificationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientUid: 'ana',
        type: 'booking_rescheduled',
        params: expect.objectContaining({ startsAt: '2026-11-12T11:00:00.000Z' }),
      })
    );
    expect(enqueuePurchaseEmailUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'purchase_rescheduled', recipientUid: 'ana' })
    );
  });
});
