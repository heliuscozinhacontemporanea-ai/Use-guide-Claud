import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PurchaseEmailContent, PurchaseEmailEntry } from '../../../domain/notifications';

const m = vi.hoisted(() => ({
  enqueue: vi.fn(),
  dispatch: vi.fn(),
  recipient: vi.fn(),
  order: vi.fn(),
  refunds: vi.fn(),
  booking: vi.fn(),
  payout: vi.fn(),
  intent: vi.fn(),
  recovery: vi.fn(),
  promo: vi.fn(),
  seller: vi.fn(),
}));
vi.mock('../../../domain/notifications', () => ({
  enqueuePurchaseEmailUseCase: m.enqueue,
  dispatchPurchaseEmailsUseCase: m.dispatch,
  purchaseEmailId: (...parts: unknown[]) => JSON.stringify(parts),
}));
vi.mock('../../../domain/users', () => ({ getEmailRecipientUseCase: m.recipient }));
vi.mock('../../../domain/ticketing', () => ({
  getTicketOrderUseCase: m.order,
  listOrderRefundsUseCase: m.refunds,
}));
vi.mock('../../../domain/bookings', () => ({ getBookingUseCase: m.booking }));
vi.mock('../../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  paymentMethodsForService: () => ['pix', 'card'],
  getPayoutEntryForReferenceUseCase: m.payout,
  retrievePaymentIntentUseCase: m.intent,
  getRefundRecoveryUseCase: m.recovery,
  refundRecoveryId: ({ kind, id }: { kind: string; id: string }) => `rr_${kind}_${id}`,
}));
vi.mock('../../../domain/promotions', () => ({ getPromoCodeTextUseCase: m.promo }));
vi.mock('../purchases/describePurchaseSeller', () => ({ describePurchaseSeller: m.seller }));

import { dispatchPurchaseEmailsApplicationUseCase } from './dispatchPurchaseEmailsApplicationUseCase';
import { queuePurchaseCanceledEmail, queuePurchaseConfirmedEmail } from './queuePurchaseEmail';

const ORDER = {
  id: 'o1',
  code: 'UG-7K4M-9XWR',
  buyerId: 'ana',
  status: 'paid',
  locale: 'fr',
  subtotalMinor: 16000,
  discountMinor: 1600,
  serviceFeeMinor: 1440,
  paymentFeeMinor: 191,
  totalMinor: 16031,
  paymentMethod: 'pix',
  paidAt: '2026-12-20T12:03:00.000Z',
  promoCodeId: 'pc1',
  createdAt: '2026-12-20T12:00:00.000Z',
  salesPolicySnapshot: { cancellationPolicy: 'moderate' },
  eventSnapshot: {
    title: 'Luau na Duna',
    startsAt: '2027-01-03T22:00:00.000Z',
    endsAt: '2027-01-04T03:00:00.000Z',
    locationName: 'Duna do Pôr do Sol',
    city: 'Jericoacoara',
    timeZone: 'America/Fortaleza',
  },
};
const BOOKING = {
  id: 'b1',
  code: 'UG-CV32-D8NX',
  buyerId: 'ana',
  status: 'confirmed',
  kind: 'tour',
  locale: 'en',
  paymentIntentId: 'pi_1',
  participantsCount: 2,
  subtotalMinor: 24000,
  discountMinor: 0,
  serviceFeeMinor: 3600,
  paymentFeeMinor: 333,
  totalMinor: 27933,
  createdAt: '2026-12-20T12:00:00.000Z',
  lines: [
    {
      priceOptionId: 'a',
      label: { 'pt-BR': 'Adulto', en: 'Adult' },
      quantity: 2,
      unitAmountMinor: 12000,
    },
  ],
  offerSnapshot: {
    title: 'Passeio de buggy',
    startsAt: '2027-01-09T11:00:00.000Z',
    cancellationPolicy: 'moderate',
    meetingPoint: 'Praça Principal',
  },
};

const entry = (partial: Partial<PurchaseEmailEntry> = {}): PurchaseEmailEntry => ({
  id: 'e1',
  recipientUid: 'ana',
  kind: 'purchase_confirmed',
  purchase: { type: 'ticket_order', id: 'o1' },
  createdAt: '2026-12-24T12:00:00.000Z',
  attempts: 0,
  ...partial,
});

async function load(partial?: Partial<PurchaseEmailEntry>): Promise<PurchaseEmailContent | null> {
  await dispatchPurchaseEmailsApplicationUseCase();
  return m.dispatch.mock.lastCall?.[0](entry(partial));
}

beforeEach(() => {
  for (const mock of Object.values(m)) mock.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  m.recipient.mockResolvedValue({ email: 'x@example.com', preferredLocale: null });
  m.order.mockResolvedValue({ order: ORDER, items: [{ quantity: 2 }] });
  m.booking.mockResolvedValue(BOOKING);
  m.payout.mockResolvedValue({ accountKey: 'conta-1' });
  m.intent.mockResolvedValue({ paymentMethodType: 'card' });
  m.promo.mockResolvedValue('DUNA10');
  m.seller.mockResolvedValue({ name: 'Duna Eventos Ltda.', cnpj: '12345678000190' });
  m.refunds.mockResolvedValue([]);
});

describe('conteúdo do e-mail da compra', () => {
  it('ingresso: junta pedido, cupom e quem vendeu, no idioma da compra', async () => {
    expect(await load()).toMatchObject({
      to: 'x@example.com',
      locale: 'fr',
      data: {
        code: 'UG-7K4M-9XWR',
        quantity: 2,
        place: 'Duna do Pôr do Sol, Jericoacoara',
        promoCode: 'DUNA10',
        paymentMethod: 'pix',
        seller: { name: 'Duna Eventos Ltda.' },
      },
    });
    expect(m.seller).toHaveBeenCalledWith('conta-1', 'Luau na Duna');
  });

  it('o idioma escolhido nas Configurações vale mais que o da compra', async () => {
    m.recipient.mockResolvedValue({ email: 'x@example.com', preferredLocale: 'pt-BR' });
    expect(await load()).toMatchObject({ locale: 'pt-BR' });
  });

  it('reserva: nome da opção no idioma e meio de pagamento lido do Stripe', async () => {
    expect(await load({ purchase: { type: 'booking', id: 'b1' } })).toMatchObject({
      locale: 'en',
      data: {
        type: 'booking',
        place: 'Praça Principal',
        paymentMethod: 'card',
        lines: [{ label: 'Adult', quantity: 2, amountMinor: 24000 }],
      },
    });
  });

  it('sem e-mail confirmado, de outra pessoa ou já cancelada: não envia', async () => {
    m.recipient.mockResolvedValueOnce(null);
    expect(await load()).toBeNull();
    expect(await load({ recipientUid: 'bruno' })).toBeNull();
    m.order.mockResolvedValue({ order: { ...ORDER, status: 'refunded' }, items: [] });
    expect(await load()).toBeNull();
    expect(await load({ kind: 'purchase_rescheduled' })).toBeNull();
  });

  it('cancelamento: usa o reembolso desta entrada', async () => {
    m.order.mockResolvedValue({ order: { ...ORDER, status: 'refunded' }, items: [] });
    m.refunds.mockResolvedValue([
      { id: 'r2', amountMinor: 1, createdAt: 'x' },
      { id: 'r1', amountMinor: 7500, ticketId: 't1', createdAt: '2026-12-24T10:00:00.000Z' },
    ]);
    expect(await load({ kind: 'purchase_canceled', refundId: 'r1' })).toMatchObject({
      data: { refund: { amountMinor: 7500, partial: true, dateCanceled: false } },
    });
  });

  it('nova data: 7 dias para cancelar, sem passar do início', async () => {
    const order = { ...ORDER, rescheduledAt: '2026-12-31T12:00:00.000Z' };
    m.order.mockResolvedValue({ order, items: [] });
    expect(await load({ kind: 'purchase_rescheduled' })).toMatchObject({
      data: { rescheduleRefundUntil: ORDER.eventSnapshot.startsAt },
    });
  });

  it('recusa do banco: só enquanto a chave Pix ainda falta', async () => {
    m.recovery.mockResolvedValueOnce({ status: 'awaiting_key' });
    expect(await load({ kind: 'refund_refused', refundId: 'r1' })).not.toBeNull();
    expect(m.recovery).toHaveBeenCalledWith('rr_ticket_r1');
    m.recovery.mockResolvedValueOnce({ status: 'paid' });
    expect(await load({ kind: 'refund_refused', refundId: 'r1' })).toBeNull();
  });
});

describe('entrada na fila', () => {
  const purchase = { type: 'ticket_order', id: 'o1' } as const;

  it('comprovante: a falha sobe, para o Stripe reenviar o aviso', async () => {
    m.enqueue.mockRejectedValue(new Error('fora do ar'));
    await expect(queuePurchaseConfirmedEmail(purchase, 'ana')).rejects.toThrow('fora do ar');
  });

  it('cancelamento: a falha não desfaz o reembolso, e cada reembolso tem o seu e-mail', async () => {
    m.enqueue.mockRejectedValueOnce(new Error('fora do ar'));
    await expect(queuePurchaseCanceledEmail(purchase, 'ana')).resolves.toBeUndefined();
    await queuePurchaseCanceledEmail(purchase, 'ana', { refundId: 'r1' });
    await queuePurchaseCanceledEmail(purchase, 'ana', { refundId: 'r2' });
    const ids = m.enqueue.mock.calls.map(([item]) => item.id);
    expect(new Set(ids).size).toBe(3);
  });
});
