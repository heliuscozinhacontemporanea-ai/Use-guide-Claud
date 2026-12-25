import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/ticketing', async () => {
  const errors = await import('../../../domain/ticketing/errors/ticketingDomainError');
  return {
    OrderNotFoundError: errors.OrderNotFoundError,
    TicketingDomainError: errors.TicketingDomainError,
    expireTicketOrderUseCase: vi.fn(),
    getTicketOrderUseCase: vi.fn(),
  };
});
vi.mock('../../../domain/bookings', async () => ({
  BookingDomainError: (await import('../../../domain/bookings/errors/bookingDomainError'))
    .BookingDomainError,
  expireOverdueBookingUseCase: vi.fn(),
  getBookingForActorUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment', () => ({
  cancelPaymentIntentUseCase: vi.fn().mockResolvedValue(true),
  getPaymentReferenceUseCase: vi.fn(),
  retrievePaymentIntentUseCase: vi.fn(),
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: vi.fn().mockResolvedValue(undefined),
}));

import { expireOverdueBookingUseCase, getBookingForActorUseCase } from '../../../domain/bookings';
import { createNotificationUseCase } from '../../../domain/notifications';
import {
  cancelPaymentIntentUseCase,
  getPaymentReferenceUseCase,
  retrievePaymentIntentUseCase,
} from '../../../domain/payment';
import { expireTicketOrderUseCase, getTicketOrderUseCase } from '../../../domain/ticketing';
import { expireBookingApplicationUseCase } from '../bookings/expireBookingApplicationUseCase';
import { expireTicketOrderApplicationUseCase } from './expireTicketOrderApplicationUseCase';
import { getBookingPaymentStatusApplicationUseCase } from './getBookingPaymentStatusApplicationUseCase';
import { getTicketOrderPaymentStatusApplicationUseCase } from './getTicketOrderPaymentStatusApplicationUseCase';
import { type PurchasePaymentState, resolvePaymentOutcome } from './resolvePaymentOutcome';

const FUTURE = '2099-01-01T00:00:00.000Z';
const PAST = '2020-01-01T00:00:00.000Z';
const BUYER = { uid: 'b1' };

const recorded = (status: string | null) =>
  vi.mocked(getPaymentReferenceUseCase).mockResolvedValue({
    referenceType: 'ticket_order',
    referenceId: 'ord-1',
    status,
    payerUid: 'b1',
    amountMinor: 1000,
  });
const live = (status: string, declined = false) =>
  vi.mocked(retrievePaymentIntentUseCase).mockResolvedValue({ status, declined } as never);

describe('resolvePaymentOutcome (D52)', () => {
  beforeEach(() => vi.clearAllMocks());

  const open: PurchasePaymentState = { phase: 'open', expiresAt: FUTURE, paymentIntentId: 'pi_1' };

  it('pago e encerrado não consultam o Stripe', async () => {
    await expect(resolvePaymentOutcome({ ...open, phase: 'paid' })).resolves.toBe('confirmed');
    await expect(resolvePaymentOutcome({ ...open, phase: 'closed' })).resolves.toBe('closed');
    expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it('esperando o banco dentro do prazo: confirmando, sem consultar o Stripe a cada volta', async () => {
    recorded('pending');
    await expect(resolvePaymentOutcome(open)).resolves.toBe('confirming');
    expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it('recusa gravada só vale se o pagamento ainda estiver recusado', async () => {
    recorded('failed');
    live('requires_payment_method', true);
    await expect(resolvePaymentOutcome(open)).resolves.toBe('declined');
    live('processing');
    await expect(resolvePaymentOutcome(open)).resolves.toBe('confirming');
    live('requires_action');
    await expect(resolvePaymentOutcome(open)).resolves.toBe('confirming');
  });

  it('nunca diz "nada foi cobrado" sem ter certeza', async () => {
    const late = { ...open, phase: 'expired' as const, expiresAt: PAST };
    recorded('pending');
    for (const status of ['succeeded', 'processing']) {
      live(status);
      await expect(resolvePaymentOutcome(late)).resolves.toBe('confirming');
    }
    vi.mocked(retrievePaymentIntentUseCase).mockRejectedValueOnce(new Error('stripe fora'));
    await expect(resolvePaymentOutcome(late)).resolves.toBe('confirming');
    recorded('succeeded');
    await expect(resolvePaymentOutcome(late)).resolves.toBe('confirming');
    recorded('failed');
    live('requires_payment_method', true);
    await expect(resolvePaymentOutcome(late)).resolves.toBe('expired');
  });

  it('o prazo vale pela hora, mesmo antes de o job expirar o pedido', async () => {
    recorded('pending');
    live('requires_payment_method');
    await expect(resolvePaymentOutcome({ ...open, expiresAt: PAST })).resolves.toBe('expired');
  });

  it('sem pagamento criado: o prazo decide', async () => {
    const none = { ...open, paymentIntentId: undefined };
    await expect(resolvePaymentOutcome(none)).resolves.toBe('confirming');
    await expect(resolvePaymentOutcome({ ...none, expiresAt: PAST })).resolves.toBe('expired');
  });

  it.each(['refund_requested', 'refunded'])('devolução pedida (%s) aparece como tal', async (s) => {
    recorded(s);
    await expect(resolvePaymentOutcome({ ...open, phase: 'expired' })).resolves.toBe('late_refund');
  });
});

const ORDER = {
  id: 'ord-1',
  buyerId: 'b1',
  status: 'paid',
  eventListingId: 'ev-1',
  totalMinor: 11000,
  expiresAt: FUTURE,
  buyerSnapshot: { name: 'Nome', email: 'x@exemplo.test' },
  eventSnapshot: { title: 'Luau', timeZone: 'America/Fortaleza', city: 'Jijoca' },
};
const BOOKING = {
  id: 'bk-1',
  buyerId: 'b1',
  sellerPartnerId: 'p1',
  status: 'confirmed',
  guideItemId: 'item-1',
  totalMinor: 20000,
  expiresAt: null,
  contactPhone: '+5588998123456',
  offerSnapshot: { title: 'Passeio', timeZone: 'America/Fortaleza', city: 'Jijoca' },
};

describe('em que ponto está o pagamento da compra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getTicketOrderUseCase).mockResolvedValue({ order: ORDER } as never);
    vi.mocked(getBookingForActorUseCase).mockResolvedValue({ booking: BOOKING } as never);
  });

  it('a resposta sai campo a campo, sem nome, e-mail nem telefone', async () => {
    await expect(getTicketOrderPaymentStatusApplicationUseCase(BUYER, 'ord-1')).resolves.toEqual({
      id: 'ord-1',
      outcome: 'confirmed',
      itemId: 'ev-1',
      title: 'Luau',
      totalMinor: 11000,
      expiresAt: FUTURE,
      serverNow: expect.any(String),
      timeZone: 'America/Fortaleza',
      city: 'Jijoca',
    });
    await expect(
      getBookingPaymentStatusApplicationUseCase({ ...BUYER, admin: false }, 'bk-1')
    ).resolves.toEqual({
      id: 'bk-1',
      outcome: 'confirmed',
      itemId: 'item-1',
      title: 'Passeio',
      totalMinor: 20000,
      expiresAt: null,
      serverNow: expect.any(String),
      timeZone: 'America/Fortaleza',
      city: 'Jijoca',
    });
  });

  it('quem vende também não consulta o pagamento de quem comprou (IDOR)', async () => {
    await expect(
      getTicketOrderPaymentStatusApplicationUseCase({ uid: 'p1' }, 'ord-1')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const partner = { uid: 'p1', admin: false };
    await expect(getBookingPaymentStatusApplicationUseCase(partner, 'bk-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(expireBookingApplicationUseCase(partner, 'bk-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(expireTicketOrderApplicationUseCase({ uid: 'p1' }, 'ord-1')).rejects.toMatchObject(
      { code: 'FORBIDDEN' }
    );
    expect(expireOverdueBookingUseCase).not.toHaveBeenCalled();
    expect(expireTicketOrderUseCase).not.toHaveBeenCalled();
  });
});

describe('o app avisa que o tempo acabou', () => {
  const order = (over: Record<string, unknown>) =>
    vi.mocked(getTicketOrderUseCase).mockResolvedValue({
      order: { ...ORDER, status: 'pending_payment', paymentIntentId: 'pi_1', ...over },
    } as never);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(expireTicketOrderUseCase).mockResolvedValue({ alreadyReleased: false } as never);
    vi.mocked(cancelPaymentIntentUseCase).mockResolvedValue(true);
  });

  it('libera e manda "Compra não concluída" com a mesma chave do job (B124)', async () => {
    order({ expiresAt: PAST });
    await expireTicketOrderApplicationUseCase(BUYER, 'ord-1');
    expect(createNotificationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientUid: 'b1',
        type: 'purchase_expired',
        dedupeKey: 'purchase_expired_ord-1',
      })
    );
  });

  it.each([
    ['antes do prazo é desistência', { expiresAt: FUTURE }, false],
    ['já liberado pelo job', { expiresAt: PAST }, true],
    ['nunca chegou ao pagamento', { expiresAt: PAST, paymentIntentId: undefined }, false],
  ])('sem aviso quando %s', async (_name, over, alreadyReleased) => {
    order(over);
    vi.mocked(expireTicketOrderUseCase).mockResolvedValue({ alreadyReleased } as never);
    await expireTicketOrderApplicationUseCase(BUYER, 'ord-1');
    expect(expireTicketOrderUseCase).toHaveBeenCalledWith('ord-1');
    expect(createNotificationUseCase).not.toHaveBeenCalled();
  });

  it('mudou a escolha antes do prazo: a cobrança cai antes de soltar os ingressos (B137)', async () => {
    order({ expiresAt: FUTURE });
    vi.mocked(cancelPaymentIntentUseCase).mockResolvedValueOnce(true);
    await expireTicketOrderApplicationUseCase(BUYER, 'ord-1');
    expect(cancelPaymentIntentUseCase).toHaveBeenCalledWith('pi_1');
    expect(expireTicketOrderUseCase).toHaveBeenCalledWith('ord-1');
  });

  it('pagamento já feito ou em análise: não solta os ingressos', async () => {
    order({ expiresAt: FUTURE });
    vi.mocked(cancelPaymentIntentUseCase).mockResolvedValueOnce(false);
    await expect(expireTicketOrderApplicationUseCase(BUYER, 'ord-1')).rejects.toMatchObject({
      code: 'PAYMENT_ALREADY_STARTED',
    });
    expect(expireTicketOrderUseCase).not.toHaveBeenCalled();
  });

  it('reserva: avisa só quando expirou agora', async () => {
    vi.mocked(getBookingForActorUseCase).mockResolvedValue({ booking: BOOKING } as never);
    vi.mocked(expireOverdueBookingUseCase).mockResolvedValueOnce(null);
    await expireBookingApplicationUseCase({ ...BUYER, admin: false }, 'bk-1');
    expect(createNotificationUseCase).not.toHaveBeenCalled();
    vi.mocked(expireOverdueBookingUseCase).mockResolvedValueOnce({
      ...BOOKING,
      paymentIntentId: 'pi_1',
    } as never);
    await expireBookingApplicationUseCase({ ...BUYER, admin: false }, 'bk-1');
    expect(createNotificationUseCase).toHaveBeenCalledTimes(1);
  });
});
