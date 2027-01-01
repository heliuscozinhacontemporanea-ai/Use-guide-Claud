import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { VerifiedWebhookEvent } from '../../../domain/payment';
import type { InMemoryPaymentMonitorAdapter } from '../../../domain/payment/adapters/inMemoryPaymentMonitorAdapter';
import type { InMemoryWebhookEventLog } from '../../../domain/payment/adapters/inMemoryWebhookEventLog';
import type { ActivityPeriod } from '../../../domain/payment/ports/providerActivityPort';

const world = vi.hoisted(() => ({
  nowMs: 0,
  provider: [] as VerifiedWebhookEvent[],
  log: null as unknown as InMemoryWebhookEventLog,
  monitor: null as unknown as InMemoryPaymentMonitorAdapter,
  cases: null as unknown as InMemoryCaseStore,
  reconcile: vi.fn(),
  paymentStatus: 'succeeded',
}));
const now = () => new Date(world.nowMs);

vi.mock('../../../domain/payment/factory', async () => {
  const { StripeWatchService } = await import(
    '../../../domain/payment/services/stripeWatchService'
  );
  const { WebhookEventService } = await import(
    '../../../domain/payment/services/webhookEventService'
  );
  const activity = {
    listEvents: async ({ from, to }: ActivityPeriod) =>
      world.provider.filter(({ created }) => {
        const at = created * 1000;
        return at >= from.getTime() && at < to.getTime();
      }),
    getEvent: async (id: string) => world.provider.find((event) => event.id === id) ?? null,
  };
  return {
    get webhookEventService() {
      return new WebhookEventService(world.log);
    },
    get stripeWatchService() {
      return new StripeWatchService(world.monitor, activity as never, world.log, now);
    },
    stripePaymentService: {
      getPaymentReference: async () => ({ status: world.paymentStatus }),
    },
  };
});
vi.mock('../../../domain/casework/factory', async () => {
  const { CasePaymentCheckService } = await import(
    '../../../domain/casework/services/casePaymentCheckService'
  );
  return { getCasePaymentCheckService: () => new CasePaymentCheckService(world.cases, now) };
});
vi.mock('../reconcileStripeWebhookEventApplicationUseCase', () => ({
  reconcileStripeWebhookEventApplicationUseCase: world.reconcile,
}));

import { InMemoryCaseStore as Cases } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { getStripeWatchSummaryUseCase } from '../../../domain/payment';
import { InMemoryPaymentMonitorAdapter as Monitor } from '../../../domain/payment/adapters/inMemoryPaymentMonitorAdapter';
import { InMemoryWebhookEventLog as Log } from '../../../domain/payment/adapters/inMemoryWebhookEventLog';
import { processStripeEventApplicationUseCase } from './processStripeEventApplicationUseCase';
import { watchStripeEventsApplicationUseCase } from './watchStripeEventsApplicationUseCase';

const MINUTE = 60_000;
const START = Date.parse('2026-12-24T13:00:00.000Z');
const at = (minutes: number) => new Date(START + minutes * MINUTE).toISOString();

/** Um aviso que o Stripe criou agora; `delivered`: também chegou ao app. */
async function stripeCreates(id: string, over: { type?: string; delivered?: boolean } = {}) {
  const event: VerifiedWebhookEvent = {
    id,
    type: over.type ?? 'payment_intent.succeeded',
    created: world.nowMs / 1000,
    dataObject: { id: `pi_${id}`, metadata: { referenceType: 'booking', referenceId: 'bk_1' } },
  };
  world.provider.push(event);
  if (over.delivered) await processStripeEventApplicationUseCase(event, 'delivery');
  return event;
}
const round = (minute: number) => {
  world.nowMs = START + minute * MINUTE;
  return watchStripeEventsApplicationUseCase(() => world.nowMs);
};
const openCases = () => [...world.cases.cases.values()].filter((item) => item.state !== 'resolved');

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  world.nowMs = START;
  world.provider = [];
  world.log = new Log(now);
  world.monitor = new Monitor();
  world.cases = new Cases();
  world.reconcile.mockReset().mockResolvedValue({ processed: true });
  world.paymentStatus = 'succeeded';
});

describe('vigia dos avisos do Stripe (D56)', () => {
  it('tudo entregue: não trata de novo, não alerta e guarda até onde já viu', async () => {
    await stripeCreates('a', { delivered: true });
    await expect(round(5)).resolves.toEqual({ found: 0, settled: 0, failed: 0, alert: null });
    expect(world.reconcile).toHaveBeenCalledTimes(1);
    expect(world.monitor.watch).toMatchObject({
      coveredUntil: at(2),
      checkedAt: at(5),
      unsettled: [],
      alert: null,
    });
  });

  it('o aviso que não chegou é buscado e tratado uma vez só', async () => {
    const event = await stripeCreates('a');
    await expect(round(5)).resolves.toMatchObject({ found: 1, settled: 1, alert: null });
    expect(world.reconcile).toHaveBeenCalledWith(event);
    // O Stripe entrega depois: a resposta é "já tratado", e a compra não muda de novo.
    await expect(processStripeEventApplicationUseCase(event, 'delivery')).resolves.toBe(
      'already_processed'
    );
    await round(10);
    expect(world.reconcile).toHaveBeenCalledTimes(1);
    await expect(getStripeWatchSummaryUseCase()).resolves.toMatchObject({
      lastReceivedAt: at(5),
      failuresLastHour: 1,
      recoveredPurchases: 1,
      waitingPurchases: 0,
      alert: null,
    });
  });

  it('um aviso de menos de 3 minutos ainda pode chegar sozinho', async () => {
    await round(0);
    world.nowMs = START + 4 * MINUTE;
    await stripeCreates('a');
    await expect(round(5)).resolves.toMatchObject({ found: 0 });
    await expect(round(10)).resolves.toMatchObject({ found: 1, settled: 1 });
  });

  it('10 minutos sem o Stripe entregar: alerta, caso da Operação técnica e fim sozinho', async () => {
    await stripeCreates('antes', { delivered: true });
    await round(1);
    world.nowMs = START + 2 * MINUTE;
    await stripeCreates('a');
    await expect(round(6)).resolves.toMatchObject({ settled: 1, alert: null });
    // Sem nenhuma venda nova depois dele, o silêncio continua contando.
    await expect(round(12)).resolves.toMatchObject({ found: 0, alert: 'silent' });
    await round(17);
    expect(openCases()).toHaveLength(1);
    const [supportCase] = openCases();
    expect(supportCase).toMatchObject({
      topic: 'stripe_events',
      queue: 'ops',
      requesterUid: null,
      subject: { type: 'system', id: 'stripe_events' },
      cause: { code: 'stripe_silent', facts: { since: at(2) } },
      dueAt: at(72),
    });
    await expect(getStripeWatchSummaryUseCase()).resolves.toMatchObject({
      alert: { problem: 'silent', since: at(2), caseId: supportCase?.id },
    });

    world.nowMs = START + 18 * MINUTE;
    await stripeCreates('volta', { delivered: true });
    await expect(round(22)).resolves.toMatchObject({ alert: null });
    expect(openCases()).toEqual([]);
    expect(world.cases.cases.get(supportCase?.id ?? '')).toMatchObject({ outcome: 'stripe_back' });

    // Outro silêncio, outro caso.
    world.nowMs = START + 30 * MINUTE;
    await stripeCreates('b');
    await round(41);
    expect(world.cases.cases.size).toBe(2);
  });

  it('sem venda não há silêncio: nenhum alerta', async () => {
    await stripeCreates('a', { delivered: true });
    for (const minute of [5, 60, 600]) {
      await expect(round(minute)).resolves.toMatchObject({ found: 0, alert: null });
    }
  });

  it('o app falha ao tratar: tenta de novo a cada rodada, sem segurar os outros, e abre o alerta', async () => {
    world.reconcile.mockImplementation(async (event: VerifiedWebhookEvent) => {
      if (event.id === 'ruim') throw new Error('falha nossa');
      return { processed: true };
    });
    await stripeCreates('ruim', { delivered: true });
    await stripeCreates('bom', { type: 'charge.refunded' });
    await expect(round(5)).resolves.toMatchObject({ found: 2, settled: 1, failed: 1, alert: null });
    await expect(getStripeWatchSummaryUseCase()).resolves.toMatchObject({
      waitingPurchases: 1,
      failuresLastHour: 2,
    });
    await expect(round(12)).resolves.toMatchObject({ found: 1, failed: 1, alert: 'failing' });
    expect(openCases()).toMatchObject([{ cause: { code: 'stripe_failing' } }]);

    world.reconcile.mockResolvedValue({ processed: true });
    await expect(round(17)).resolves.toMatchObject({ settled: 1, failed: 0, alert: null });
    expect(openCases()).toEqual([]);
    expect(world.monitor.watch?.unsettled).toEqual([]);
  });

  it('pagamento atrasado que a busca devolveu não conta como compra confirmada', async () => {
    world.paymentStatus = 'refund_requested';
    await stripeCreates('a');
    await round(5);
    await expect(getStripeWatchSummaryUseCase()).resolves.toMatchObject({ recoveredPurchases: 0 });
  });

  it('sem tempo de tratar todos, a rodada seguinte recomeça do primeiro que faltou', async () => {
    await stripeCreates('a');
    world.nowMs += 1000;
    await stripeCreates('b');
    // Cada tratamento leva 36 s: o segundo já não cabe.
    let clock = 0;
    world.reconcile.mockImplementation(async () => {
      clock += 36_000;
      return { processed: true };
    });
    world.nowMs = START + 5 * MINUTE;
    await expect(
      watchStripeEventsApplicationUseCase(() => world.nowMs + clock)
    ).resolves.toMatchObject({ found: 2, settled: 1, failed: 0 });
    expect(world.monitor.watch?.coveredUntil).toBe('2026-12-24T13:00:01.000Z');
    await expect(round(10)).resolves.toMatchObject({ found: 1, settled: 1 });
    expect(world.reconcile).toHaveBeenCalledTimes(2);
  });

  it('depois de 3 dias o aviso que nunca funcionou sai da busca', async () => {
    world.reconcile.mockRejectedValue(new Error('falha nossa'));
    await stripeCreates('ruim');
    await round(5);
    expect(world.monitor.watch?.unsettled).toHaveLength(1);
    await round(3 * 24 * 60 + 10);
    expect(world.monitor.watch?.unsettled).toEqual([]);
  });
});
