import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { ProviderPayment, ProviderRefundActivity } from '../../../domain/payment';
import type { InMemoryPaymentMonitorAdapter } from '../../../domain/payment/adapters/inMemoryPaymentMonitorAdapter';
import type { SupportPurchase } from '../support/supportPurchase';

const world = vi.hoisted(() => ({
  nowMs: 0,
  payments: [] as ProviderPayment[],
  refunds: [] as ProviderRefundActivity[],
  monitor: null as unknown as InMemoryPaymentMonitorAdapter,
  cases: null as unknown as InMemoryCaseStore,
  /** Situação do pagamento no app; sem entrada, o app não o conhece. */
  references: new Map<string, string>(),
  /** Pagamento de cada repasse, por compra. */
  payouts: new Map<string, string>(),
  purchases: new Map<string, SupportPurchase>(),
  confirmBooking: vi.fn(),
  confirmOrder: vi.fn(),
  activatePlan: vi.fn(),
  payDebt: vi.fn(),
  reapplyDispute: vi.fn(),
  hold: vi.fn(),
}));
const now = () => new Date(world.nowMs);

vi.mock('../../../domain/payment', async () => {
  const { PaymentCheckService } = await import(
    '../../../domain/payment/services/paymentCheckService'
  );
  const activity = {
    listPayments: async () => world.payments,
    listRefunds: async () => world.refunds,
  };
  const service = () => new PaymentCheckService(world.monitor, activity as never, now);
  return {
    listNewPaymentActivityUseCase: () => service().listNewActivity(),
    recordPaymentCheckUseCase: (round: never) => service().record(round),
    listPaymentChecksUseCase: (limit: number) => service().listDays(limit),
    getPaymentReferenceUseCase: async (id: string) => {
      const status = world.references.get(id);
      return status ? { status } : null;
    },
    getPayoutEntryForReferenceUseCase: async (_type: string, id: string) => {
      const paymentIntentId = world.payouts.get(id);
      return paymentIntentId ? { paymentIntentId } : null;
    },
    getProviderPaymentObjectUseCase: async (id: string) => ({ id, amount_received: 8_300 }),
    markAccountDebtPaidUseCase: world.payDebt,
    holdPayoutForRefundUseCase: world.hold,
  };
});
vi.mock('../../../domain/casework/factory', async () => {
  const { CasePaymentCheckService } = await import(
    '../../../domain/casework/services/casePaymentCheckService'
  );
  return { getCasePaymentCheckService: () => new CasePaymentCheckService(world.cases, now) };
});
vi.mock('../bookings/confirmPaidBookingApplicationUseCase', () => ({
  confirmPaidBookingApplicationUseCase: world.confirmBooking,
}));
vi.mock('../purchases/confirmPaidTicketOrderApplicationUseCase', () => ({
  confirmPaidTicketOrderApplicationUseCase: world.confirmOrder,
}));
vi.mock('../activatePlanPaymentApplicationUseCase', () => ({
  activatePlanPaymentApplicationUseCase: world.activatePlan,
}));
vi.mock('../disputes/reapplyOpenDisputeApplicationUseCase', () => ({
  reapplyOpenDisputeApplicationUseCase: world.reapplyDispute,
}));
vi.mock('../support/supportPurchase', () => ({
  findSupportPurchase: async (type: string, id: string) =>
    world.purchases.get(`${type}/${id}`) ?? null,
}));

import { InMemoryCaseStore as Cases } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { InMemoryPaymentMonitorAdapter as Monitor } from '../../../domain/payment/adapters/inMemoryPaymentMonitorAdapter';
import { FEE_ENV } from '../../../test/fees';
import { runPaymentCheckApplicationUseCase } from './runPaymentCheckApplicationUseCase';

const TODAY = '2026-12-24';
const PAID_AT = '2026-12-24T03:00:00.000Z';

const paid = (
  paymentIntentId: string,
  referenceType: string,
  referenceId: string,
  paidAt = PAID_AT
): ProviderPayment => ({
  paymentIntentId,
  paidAt,
  metadata: { referenceType, referenceId },
  returned: false,
  fee: null,
});

const refunded = (over: Partial<ProviderRefundActivity> = {}): ProviderRefundActivity => ({
  refundId: 're_1',
  createdAt: '2026-12-24T04:00:00.000Z',
  paymentIntentId: 'pi_1',
  status: 'succeeded',
  metadata: {},
  paymentMetadata: { referenceType: 'booking', referenceId: 'bk_1' },
  amountMinor: 8_300,
  paidMinor: 8_300,
  refundedMinor: 8_300,
  ...over,
});

function sells(type: 'booking' | 'ticket_order', id: string, status: string) {
  world.purchases.set(`${type}/${id}`, {
    type,
    subject: { type, id, code: 'UG-4HQP-2C9T', title: 'Passeio de buggy', startsAt: null },
    buyerUid: 'ana',
    sellerUid: 'seller',
    ...(type === 'booking' ? { booking: { id, status } } : { order: { id, status } }),
  } as unknown as SupportPurchase);
}
/** A conferência do dia seguinte: na mesma hora não haveria período novo a olhar. */
const nextDay = () => {
  world.nowMs += 24 * 60 * 60_000;
  return runPaymentCheckApplicationUseCase();
};
const cases = () =>
  [...world.cases.cases.values()].map(({ topic, state, cause, relatedUids }) => ({
    topic,
    state,
    code: cause?.code,
    relatedUids,
  }));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  world.nowMs = Date.parse('2026-12-24T09:10:00.000Z');
  world.payments = [];
  world.refunds = [];
  world.monitor = new Monitor();
  world.cases = new Cases();
  for (const map of [world.references, world.payouts, world.purchases]) map.clear();
  world.confirmBooking.mockReset().mockResolvedValue('confirmed');
  world.confirmOrder.mockReset().mockResolvedValue('confirmed');
  world.activatePlan.mockReset().mockResolvedValue(undefined);
  world.payDebt.mockReset().mockResolvedValue(false);
  world.reapplyDispute.mockReset().mockResolvedValue(undefined);
  world.hold.mockReset().mockResolvedValue(undefined);
});

describe('conferência diária entre o Stripe e o app (D56)', () => {
  it('dia sem diferença: conta o que é do app e não muda nada', async () => {
    sells('booking', 'bk_1', 'confirmed');
    world.payouts.set('bk_1', 'pi_1');
    world.references.set('pi_2', 'refunded').set('pi_3', 'succeeded');
    world.payments = [
      paid('pi_1', 'booking', 'bk_1'),
      paid('pi_2', 'ticket_order', 'ord_2'),
      paid('pi_3', 'plan_payment', 'plan_1'),
      paid('pi_4', 'account_debt', 'debt_1'),
      paid('pi_5', '', ''),
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({
      day: TODAY,
      coveredUntil: '2026-12-24T08:55:00.000Z',
      payments: 4,
      corrected: 0,
      casesOpened: 0,
      failed: 0,
    });
    for (const untouched of [world.confirmBooking, world.confirmOrder, world.activatePlan]) {
      expect(untouched).not.toHaveBeenCalled();
    }
  });

  it('pago no Stripe e não no app: confirma sozinha a compra, o plano e a dívida', async () => {
    sells('booking', 'bk_1', 'pending_payment');
    sells('ticket_order', 'ord_1', 'pending_payment');
    world.payDebt.mockResolvedValue(true);
    world.payments = [
      paid('pi_1', 'booking', 'bk_1'),
      paid('pi_2', 'ticket_order', 'ord_1'),
      paid('pi_3', 'plan_payment', 'plan_1'),
      paid('pi_4', 'account_debt', 'debt_1'),
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({
      payments: 4,
      corrected: 4,
      casesOpened: 0,
    });
    expect(world.confirmBooking).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'pi_1' }),
      'bk_1'
    );
    expect(world.confirmOrder).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'pi_2' }),
      'ord_1'
    );
    // Um aviso de contestação pode ter chegado antes da confirmação.
    expect(world.reapplyDispute).toHaveBeenCalledWith('pi_1');
    expect(cases()).toEqual([]);
  });

  it('o que a compra não aceita mais vira caso, uma vez só, e nada é devolvido sozinho', async () => {
    sells('booking', 'bk_1', 'expired');
    sells('ticket_order', 'ord_1', 'paid');
    world.confirmBooking.mockResolvedValue('late');
    world.confirmOrder.mockResolvedValue('mismatch');
    world.payments = [paid('pi_1', 'booking', 'bk_1'), paid('pi_2', 'ticket_order', 'ord_1')];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({
      corrected: 0,
      casesOpened: 2,
    });
    const relatedUids = ['ana', 'seller'];
    expect(cases()).toEqual([
      { topic: 'payment_unmatched', state: 'queued', code: 'payment_unmatched_late', relatedUids },
      { topic: 'payment_unmatched', state: 'queued', code: 'payment_unmatched_other', relatedUids },
    ]);
    await expect(nextDay()).resolves.toMatchObject({ payments: 2, casesOpened: 0 });
    expect(world.cases.cases.size).toBe(2);
  });

  it('pagamento que já voltou inteiro não confirma nada nem vira caso', async () => {
    sells('ticket_order', 'ord_1', 'expired');
    world.confirmOrder.mockResolvedValue('refused');
    world.payments = [
      { ...paid('pi_1', 'ticket_order', 'ord_1'), returned: true },
      { ...paid('pi_2', 'plan_payment', 'plan_1'), returned: true },
      { ...paid('pi_3', 'account_debt', 'debt_1'), returned: true },
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({
      payments: 3,
      corrected: 0,
      casesOpened: 0,
    });
    expect(world.confirmOrder).not.toHaveBeenCalled();
    expect(world.activatePlan).not.toHaveBeenCalled();
    expect(world.payDebt).not.toHaveBeenCalled();
  });

  it('reembolso feito pelo painel do Stripe: caso para a equipe e repasse parado', async () => {
    sells('booking', 'bk_1', 'confirmed');
    world.refunds = [
      refunded(),
      refunded({ refundId: 're_app', metadata: { refundId: 'rf_1' } }),
      refunded({ refundId: 're_pendente', status: 'pending' }),
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({ casesOpened: 1 });
    expect(cases()).toMatchObject([{ topic: 'refund_outside_app', state: 'queued' }]);
    expect(world.hold).toHaveBeenCalledExactlyOnceWith('booking', 'bk_1');
  });

  it('caso já decidido não para o repasse de novo', async () => {
    sells('booking', 'bk_1', 'confirmed');
    world.refunds = [refunded()];
    await runPaymentCheckApplicationUseCase();
    const [open] = [...world.cases.cases.values()];
    if (!open) throw new Error('sem caso');
    world.cases.cases.set(open.id, { ...open, state: 'resolved' });
    world.hold.mockClear();
    await nextDay();
    expect(world.hold).not.toHaveBeenCalled();
    expect(world.cases.cases.size).toBe(1);
  });

  it('a devolução de uma compra já terminada fecha o pagamento que estava parado', async () => {
    sells('booking', 'bk_1', 'expired');
    world.confirmBooking.mockResolvedValue('late');
    world.payments = [paid('pi_1', 'booking', 'bk_1')];
    await runPaymentCheckApplicationUseCase();
    world.payments = [];
    world.refunds = [refunded({ refundedMinor: 3_000 })];
    await nextDay();
    expect(cases()).toMatchObject([{ state: 'queued' }]);
    world.refunds = [refunded()];
    await nextDay();
    expect(cases()).toMatchObject([{ topic: 'payment_unmatched', state: 'resolved' }]);
    expect(world.hold).not.toHaveBeenCalled();
  });

  it('um pagamento com erro não para os outros, e a próxima conferência volta até ele', async () => {
    sells('booking', 'bk_1', 'pending_payment');
    sells('ticket_order', 'ord_1', 'pending_payment');
    world.confirmBooking.mockRejectedValue(new Error('Firestore fora'));
    world.payments = [
      paid('pi_1', 'booking', 'bk_1', '2026-12-24T05:00:00.000Z'),
      paid('pi_2', 'ticket_order', 'ord_1'),
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({
      coveredUntil: '2026-12-24T05:00:00.000Z',
      payments: 1,
      corrected: 1,
      failed: 1,
    });
  });
});

describe('tarifa do Stripe contra a configuração (D57)', () => {
  beforeEach(() => {
    for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
    for (const id of ['bk_1', 'bk_2', 'bk_3']) {
      sells('booking', id, 'confirmed');
      world.payouts.set(id, `pi_${id}`);
    }
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  const charged = (
    id: string,
    variant: 'pix' | 'card' | 'foreign_card',
    chargedMinor: number,
    type = 'booking'
  ): ProviderPayment => ({
    ...paid(`pi_${id}`, type, id),
    fee: { variant, amountMinor: 22_955, chargedMinor },
  });

  it('tarifa igual, com a diferença de centavo do arredondamento: nada a avisar', async () => {
    world.payments = [charged('bk_1', 'pix', 274), charged('bk_2', 'card', 954)];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({ casesOpened: 0 });
    expect(cases()).toEqual([]);
  });

  it('tarifa diferente vira um caso por forma de pagar, que termina quando ela volta a bater', async () => {
    world.payments = [
      charged('bk_1', 'card', 1_070),
      charged('bk_2', 'card', 1_070),
      charged('bk_3', 'pix', 273),
    ];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({ casesOpened: 1 });
    expect([...world.cases.cases.values()]).toMatchObject([
      {
        topic: 'stripe_fees',
        queue: 'finance',
        subject: { type: 'system', id: 'stripe_fee_card' },
        cause: {
          code: 'stripe_fee_card',
          facts: { amountMinor: 230, chargedMinor: 2_140, expectedMinor: 1_910, payments: 2 },
        },
      },
    ]);
    // Dia sem cartão não diz nada sobre a tarifa do cartão.
    world.payments = [charged('bk_3', 'pix', 273)];
    await nextDay();
    expect(cases()).toMatchObject([{ state: 'queued' }]);
    world.payments = [charged('bk_1', 'card', 955)];
    await nextDay();
    expect(cases()).toMatchObject([{ topic: 'stripe_fees', state: 'resolved' }]);
    world.payments = [charged('bk_1', 'card', 1_070)];
    await expect(nextDay()).resolves.toMatchObject({ casesOpened: 1 });
  });

  it('o plano tem tarifa própria, e sem as taxas configuradas a conferência segue', async () => {
    world.references.set('pi_plan', 'succeeded');
    world.payments = [charged('plan', 'card', 2_000, 'plan_payment')];
    await expect(runPaymentCheckApplicationUseCase()).resolves.toMatchObject({ casesOpened: 0 });
    vi.stubEnv('STRIPE_CARD_FEE_BPS', '');
    world.payments = [charged('bk_1', 'card', 2_000)];
    await expect(nextDay()).resolves.toMatchObject({ casesOpened: 0, failed: 0 });
  });
});
