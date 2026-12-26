import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Booking } from '../../../domain/bookings';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { InMemoryPayoutEntryAdapter } from '../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import type { InMemoryRefundRecoveryAdapter } from '../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter';

const world = vi.hoisted(() => ({
  store: null as unknown as InMemoryCaseStore,
  rows: null as unknown as InMemoryRefundRecoveryAdapter,
  entries: null as unknown as InMemoryPayoutEntryAdapter,
  booking: null as unknown as Booking,
  notices: [] as { type: string; recipientUid: string; dedupeKey: string }[],
  provider: { refundPayment: vi.fn(), listRefunds: vi.fn() },
}));

vi.mock('../../../domain/casework/factory', async () => {
  const { CaseRecoveryService } = await import(
    '../../../domain/casework/services/caseRecoveryService'
  );
  return { getCaseRecoveryService: () => new CaseRecoveryService(world.store) };
});
vi.mock('../../../domain/payment/factory', async () => {
  const { PayoutService } = await import('../../../domain/payment/services/payoutService');
  const { RefundRecoveryInspector } = await import(
    '../../../domain/payment/services/refundRecoveryInspector'
  );
  const { RefundRecoveryService } = await import(
    '../../../domain/payment/services/refundRecoveryService'
  );
  const payouts = () =>
    new PayoutService(
      world.entries,
      { createTransfer: vi.fn() },
      { getPayoutDestination: vi.fn() },
      { offsetFromPayout: vi.fn(), createDebt: vi.fn() },
      { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) }
    );
  const inspector = () =>
    new RefundRecoveryInspector(
      world.rows,
      world.provider,
      { getTransaction: async () => ({ status: 'succeeded', amountMinor: 15_000 }) as never },
      world.entries
    );
  return {
    get payoutService() {
      return payouts();
    },
    get refundRecoveryService() {
      return new RefundRecoveryService(world.rows, world.provider, payouts(), inspector());
    },
    stripePaymentService: {
      refundPayment: (input: unknown) => world.provider.refundPayment(input),
    },
  };
});
vi.mock('../../../domain/bookings', () => ({
  getBookingUseCase: async () => world.booking,
  markBookingRefundedUseCase: async () => {
    world.booking = { ...world.booking, status: 'refunded' };
  },
}));
vi.mock('../../../domain/ticketing', () => ({}));
vi.mock('../../../domain/events', () => ({}));
vi.mock('../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({ preferredLocale: 'fr' }),
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: (typeof world.notices)[number]) => {
    if (world.notices.some((sent) => sent.dedupeKey === notice.dedupeKey)) return;
    world.notices.push(notice);
  },
}));

import { InMemoryCaseStore as CaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { InMemoryPayoutEntryAdapter as Entries } from '../../../domain/payment/adapters/inMemoryPayoutEntryAdapter';
import { InMemoryRefundRecoveryAdapter as Rows } from '../../../domain/payment/adapters/inMemoryRefundRecoveryAdapter';
import { PayoutService } from '../../../domain/payment/services/payoutService';
import { reconcileBookingWebhookApplicationUseCase } from '../bookings/reconcileBookingWebhookApplicationUseCase';
import { sendBookingRefund } from '../bookings/sendBookingRefund';
import { settleRefundsByDisputeApplicationUseCase } from './settleRefundsByDisputeApplicationUseCase';

const refundEvent = (status: string, id = 're_1', reason = 'expired_or_canceled_card') => ({
  id: `evt_${id}_${status}`,
  type: 'refund.updated',
  created: 1,
  dataObject: {
    id,
    status,
    amount: 15_000,
    payment_intent: 'pi_1',
    metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
    ...(status === 'failed' ? { failure_reason: reason, failure_balance_transaction: 'txn' } : {}),
  },
});
const entry = () => world.entries.rows.get('po_booking_bk_1');
const cases = () => world.store.listBySubject('booking', 'bk_1', 10);
const sent = () => world.notices.map((notice) => [notice.type, notice.recipientUid]);

describe('reembolso de reserva recusado, do aviso do Stripe ao fim (D56)', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    world.store = new CaseStore();
    world.rows = new Rows();
    world.entries = new Entries();
    world.notices = [];
    world.provider.refundPayment.mockReset();
    world.provider.listRefunds.mockReset().mockResolvedValue([]);
    world.booking = {
      id: 'bk_1',
      code: 'UG-7K4M-9XWR',
      status: 'canceled',
      buyerId: 'ana',
      sellerPartnerId: 'partner',
      totalMinor: 15_000,
      paymentIntentId: 'pi_1',
      cancellation: { refundAmountMinor: 15_000 },
      offerSnapshot: {
        title: 'Passeio ao pôr do sol',
        startsAt: '2099-12-30T18:00:00.000Z',
        timeZone: 'America/Fortaleza',
      },
    } as unknown as Booking;
    await new PayoutService(
      world.entries,
      { createTransfer: vi.fn() },
      { getPayoutDestination: vi.fn() },
      { offsetFromPayout: vi.fn(), createDebt: vi.fn() },
      { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) }
    ).recordSale({
      referenceType: 'booking',
      referenceId: 'bk_1',
      code: 'UG-7K4M-9XWR',
      accountKey: 'key-1',
      paymentIntentId: 'pi_1',
      chargeId: 'ch_1',
      grossMinor: 15_000,
      buyerFeesMinor: 0,
      platformFeeMinor: 2_250,
      serviceStartsAt: '2026-12-20T23:00:00.000Z',
      timeZone: 'America/Fortaleza',
      units: 2,
      serviceEndsAt: '2099-12-30T20:00:00.000Z',
    });
  });

  it('recusa: segura o repasse, abre um caso e pede a chave uma vez, mesmo com o aviso repetido', async () => {
    await reconcileBookingWebhookApplicationUseCase(refundEvent('failed'));
    await reconcileBookingWebhookApplicationUseCase(refundEvent('failed'));
    expect(entry()?.holdReasons).toEqual(['refund']);
    expect(await cases()).toMatchObject([
      { topic: 'refund_rejected', queue: 'finance', waitingFor: 'pix_key', locale: 'fr' },
    ]);
    expect(sent()).toEqual([['refund_refused', 'ana']]);
    expect(world.rows.rows.get('rr_booking_bk_1')?.caseId).toBe((await cases())[0]?.id);
  });

  it('enviado de novo e aceito: desconta o repasse uma vez, fecha o caso e avisa', async () => {
    await reconcileBookingWebhookApplicationUseCase(refundEvent('failed'));
    await world.rows.upsert(
      'rr_booking_bk_1',
      (row) => row && { ...row, status: 'retrying', providerRefundId: 're_2' }
    );
    await reconcileBookingWebhookApplicationUseCase(refundEvent('succeeded', 're_2'));
    await reconcileBookingWebhookApplicationUseCase(refundEvent('succeeded', 're_2'));
    expect(entry()).toMatchObject({ status: 'canceled', partnerAmountMinor: 0 });
    expect(Object.keys(entry()?.refunds ?? {})).toEqual(['booking_bk_1']);
    expect(world.booking.status).toBe('refunded');
    expect(await cases()).toMatchObject([{ state: 'resolved', outcome: 'refund_sent' }]);
    expect(sent()).toEqual([
      ['refund_refused', 'ana'],
      ['refund_accepted', 'ana'],
    ]);
  });

  it('devolução de metade: o repasse solta com o que sobrou para o parceiro', async () => {
    world.booking = {
      ...world.booking,
      cancellation: { refundAmountMinor: 7_500 },
    } as unknown as Booking;
    await reconcileBookingWebhookApplicationUseCase(refundEvent('failed'));
    expect(entry()?.status).toBe('on_hold');
    const succeeded = refundEvent('succeeded', 're_2');
    succeeded.dataObject.amount = 7_500;
    await reconcileBookingWebhookApplicationUseCase(succeeded);
    // 7.500 que ficaram, menos 15% da plataforma.
    expect(entry()).toMatchObject({ status: 'pending', partnerAmountMinor: 6_375 });
  });

  it('o Stripe não respondeu: a reserva segue cancelada, a equipe tenta e o comprador não é cobrado de nada', async () => {
    world.provider.refundPayment.mockRejectedValueOnce(new Error('timeout'));
    expect(await sendBookingRefund(world.booking, 15_000, 'refund_booking_bk_1')).toBe(true);
    expect(await sendBookingRefund(world.booking, 15_000, 'refund_booking_bk_1')).toBe(true);
    expect(world.provider.refundPayment).toHaveBeenCalledTimes(1);
    expect(await cases()).toMatchObject([{ state: 'queued', waitingFor: null }]);
    expect(sent()).toEqual([]);
  });

  it('contestação perdida: o caso termina e o repasse desconta o que o banco já devolveu', async () => {
    await reconcileBookingWebhookApplicationUseCase(refundEvent('failed'));
    await settleRefundsByDisputeApplicationUseCase('pi_1');
    await settleRefundsByDisputeApplicationUseCase('pi_1');
    expect(entry()).toMatchObject({ status: 'canceled', partnerAmountMinor: 0 });
    expect(await cases()).toMatchObject([{ state: 'resolved', outcome: 'settled_by_dispute' }]);
  });
});
