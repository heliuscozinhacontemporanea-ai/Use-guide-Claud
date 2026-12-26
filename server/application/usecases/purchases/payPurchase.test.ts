import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  charge: vi.fn(),
  variant: vi.fn(),
  order: vi.fn(),
  booking: vi.fn(),
}));
vi.mock('../../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  paymentMethodsForService: (await import('../../../domain/payment/utils/payoutRules'))
    .paymentMethodsForService,
  chargePurchaseUseCase: m.charge,
  readCardVariantUseCase: m.variant,
}));
vi.mock('../../../domain/ticketing', async () => ({
  ...(await import('../../../domain/ticketing/errors/ticketingDomainError')),
  getTicketOrderUseCase: m.order,
}));
vi.mock('../../../domain/bookings', async () => ({
  BookingDomainError: (await import('../../../domain/bookings/errors/bookingDomainError'))
    .BookingDomainError,
  getBookingForActorUseCase: m.booking,
}));

import { FEE_ENV } from '../../../test/fees';
import { payBookingApplicationUseCase } from '../bookings/payBookingApplicationUseCase';
import type { PayPurchaseInput } from './payPurchase';
import { payTicketOrderApplicationUseCase } from './payTicketOrderApplicationUseCase';

const APP = 'https://useguide.com.br';
const BUYER = { uid: 'ana', admin: false };
// Dois ingressos de R$ 100,00 com a taxa de serviço: R$ 220,00 antes da forma de pagar.
const ORDER = {
  id: 'ord-1',
  buyerId: 'ana',
  status: 'pending_payment',
  totalMinor: 22000,
  paymentIntentId: 'pi_1',
  expiresAt: '2026-12-01T12:10:00.000Z',
  eventSnapshot: { startsAt: '2026-12-31T22:00:00.000Z' },
};
const BOOKING = {
  id: 'bk-1',
  buyerId: 'ana',
  status: 'pending_payment',
  totalMinor: 13800,
  paymentIntentId: 'pi_2',
  expiresAt: '2026-12-01T12:10:00.000Z',
  offerSnapshot: { startsAt: '2026-12-20T11:00:00.000Z' },
};
const pix = (acceptedTotalMinor: number): PayPurchaseInput => ({
  method: { type: 'pix' },
  acceptedTotalMinor,
  attemptKey: 'toque-0001',
});
const card = (acceptedTotalMinor: number): PayPurchaseInput => ({
  method: { type: 'card', confirmationTokenId: 'ctoken_1' },
  acceptedTotalMinor,
  attemptKey: 'toque-0002',
});
const payOrder = (input: PayPurchaseInput, over: object = {}, actor = BUYER) => {
  m.order.mockResolvedValue({ order: { ...ORDER, ...over }, items: [] });
  return payTicketOrderApplicationUseCase(actor, 'ord-1', input, APP);
};
const payBooking = (input: PayPurchaseInput, over: object = {}, actor = BUYER) => {
  m.booking.mockResolvedValue({ booking: { ...BOOKING, ...over } });
  return payBookingApplicationUseCase(actor, 'bk-1', input, APP);
};

describe('pagar uma compra (D57)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date('2026-12-01T12:00:00.000Z'), toFake: ['Date'] });
    for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
    m.variant.mockResolvedValue('card');
    m.charge.mockResolvedValue({ status: 'succeeded', clientSecret: null, declineCode: null });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('cobra o total da forma escolhida, refeito no servidor', async () => {
    await expect(payOrder(pix(22265))).resolves.toEqual({
      outcome: 'submitted',
      paymentIntentId: 'pi_1',
      status: 'succeeded',
      clientSecret: null,
      declineCode: null,
    });
    expect(m.charge).toHaveBeenLastCalledWith({
      paymentIntentId: 'pi_1',
      amountMinor: 22265,
      method: { type: 'pix' },
      returnUrl: 'https://useguide.com.br/checkout/result?orderId=ord-1',
      attemptKey: 'toque-0001',
    });
    await payOrder(card(22955));
    expect(m.charge).toHaveBeenLastCalledWith(expect.objectContaining({ amountMinor: 22955 }));
    await payBooking(pix(13967));
    expect(m.charge).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amountMinor: 13967,
        returnUrl: 'https://useguide.com.br/checkout/result?bookingId=bk-1',
      })
    );
  });

  it('cartão de fora: devolve o total novo sem cobrar; com o "sim" da pessoa, cobra', async () => {
    m.variant.mockResolvedValue('foreign_card');
    await expect(payOrder(card(22955))).resolves.toEqual({
      outcome: 'total_changed',
      foreignCard: true,
      transactionFeeMinor: 1444,
      totalMinor: 23444,
    });
    expect(m.charge).not.toHaveBeenCalled();
    await expect(payOrder(card(23444))).resolves.toMatchObject({ outcome: 'submitted' });
    expect(m.charge).toHaveBeenCalledWith(expect.objectContaining({ amountMinor: 23444 }));
  });

  it('valor adulterado para baixo não cobra; para cima, cobra só o certo', async () => {
    await expect(payOrder(pix(1))).resolves.toMatchObject({
      outcome: 'total_changed',
      foreignCard: false,
      totalMinor: 22265,
    });
    expect(m.charge).not.toHaveBeenCalled();
    await payOrder(pix(99_999));
    expect(m.charge).toHaveBeenCalledWith(expect.objectContaining({ amountMinor: 22265 }));
  });

  it('Pix só para serviço em até 80 dias', async () => {
    const far = { eventSnapshot: { startsAt: '2027-03-31T22:00:00.000Z' } };
    await expect(payOrder(pix(22265), far)).rejects.toMatchObject({ code: 'PIX_UNAVAILABLE' });
    await expect(payOrder(card(22955), far)).resolves.toMatchObject({ outcome: 'submitted' });
  });

  it('IDOR: compra de outra pessoa responde como inexistente, sem cobrar', async () => {
    const intruder = { uid: 'bia', admin: false };
    await expect(payOrder(pix(22265), {}, intruder)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(payBooking(pix(13967), {}, intruder)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    // Nem a equipe paga no lugar de alguém.
    await expect(payOrder(pix(22265), {}, { uid: 'eq', admin: true })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(m.charge).not.toHaveBeenCalled();
  });

  it.each([
    [
      'pedido com o tempo encerrado',
      () => payOrder(pix(22265), { expiresAt: '2026-12-01T11:59:00.000Z' }),
      'ORDER_EXPIRED',
    ],
    ['pedido expirado', () => payOrder(pix(22265), { status: 'expired' }), 'ORDER_EXPIRED'],
    ['pedido cancelado', () => payOrder(pix(22265), { status: 'canceled' }), 'ORDER_CANCELED'],
    [
      'reserva com o tempo encerrado',
      () => payBooking(pix(13967), { expiresAt: '2026-12-01T11:59:00.000Z' }),
      'PAYMENT_WINDOW_CLOSED',
    ],
    [
      'reserva cancelada',
      () => payBooking(pix(13967), { status: 'canceled' }),
      'PAYMENT_WINDOW_CLOSED',
    ],
    [
      'pagamento que nunca foi aberto',
      () => payOrder(pix(22265), { paymentIntentId: undefined }),
      'PAYMENT_NOT_STARTED',
    ],
  ])('%s não é cobrado', async (_name, pay, code) => {
    await expect(pay()).rejects.toMatchObject({ code });
    expect(m.charge).not.toHaveBeenCalled();
  });

  it('compra já paga: responde que deu certo, sem cobrar de novo', async () => {
    const paid = { status: 'paid', paidAt: '2026-12-01T11:58:00.000Z' };
    await expect(payOrder(pix(22265), paid)).resolves.toMatchObject({ status: 'succeeded' });
    await expect(payBooking(pix(13967), { status: 'confirmed' })).resolves.toMatchObject({
      status: 'succeeded',
      paymentIntentId: 'pi_2',
    });
    expect(m.charge).not.toHaveBeenCalled();
  });

  it('sem as taxas configuradas, para em vez de cobrar um valor errado', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubEnv('STRIPE_PIX_FEE_BPS', '');
    await expect(payOrder(pix(22265))).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
    });
    expect(m.charge).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
