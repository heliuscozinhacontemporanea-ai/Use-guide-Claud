import type { PaymentMonitorRepositoryPort } from '../ports/paymentMonitorRepositoryPort';
import type { VerifiedWebhookEvent } from '../ports/paymentGatewayPort';
import type { ProviderActivityPort } from '../ports/providerActivityPort';
import type { WebhookEventLogPort } from '../ports/webhookEventLogPort';
import type {
  MissedStripeEvents,
  StripeWatchAlert,
  StripeWatchSummary,
} from '../types/paymentMonitor';
import {
  createdAtOf,
  DELIVERY_GRACE_MS,
  evaluateStripeWatch,
  FIRST_LOOKBACK_MS,
  GIVE_UP_AFTER_MS,
  needsHandling,
  toUnsettledStripeEvent,
} from '../utils/stripeWatchRules';

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;
const PURCHASE_PAID = 'payment_intent.succeeded';

/**
 * Vigia dos avisos do Stripe (D56): compara o que aconteceu lá com o que o app registrou. Não usa o filtro
 * "não entregue" do Stripe, que fica vazio quando o endpoint é desligado ou apagado.
 */
export class StripeWatchService {
  constructor(
    private readonly monitor: PaymentMonitorRepositoryPort,
    private readonly activity: ProviderActivityPort,
    private readonly log: WebhookEventLogPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** O que ainda precisa ser tratado: o que ficou da rodada anterior e o que apareceu desde ela. */
  async findMissed(): Promise<MissedStripeEvents> {
    const nowMs = this.now().getTime();
    const state = await this.monitor.getWatch();
    const from = state ? Date.parse(state.coveredUntil) : nowMs - FIRST_LOOKBACK_MS;
    // O Stripe conta em segundos inteiros: o corte também, para nenhum aviso ficar entre duas rodadas.
    const to = Math.floor((nowMs - DELIVERY_GRACE_MS) / 1000) * 1000;

    const pending = (state?.unsettled ?? []).filter(
      ({ createdAt }) => nowMs - Date.parse(createdAt) < GIVE_UP_AFTER_MS
    );
    const again = (await Promise.all(pending.map(({ id }) => this.activity.getEvent(id)))).filter(
      (event) => event !== null
    );
    const recent =
      to > from ? await this.activity.listEvents({ from: new Date(from), to: new Date(to) }) : [];
    const events = [...new Map([...again, ...recent].map((event) => [event.id, event])).values()];
    const records = await this.log.getMany(events.map(({ id }) => id));
    return {
      coveredUntil: new Date(Math.max(from, to)).toISOString(),
      events: events
        .filter((event) => needsHandling(records.get(event.id), nowMs))
        .map((event) => ({ event, received: Boolean(records.get(event.id)?.receivedAt) })),
    };
  }

  /** Grava a rodada e devolve o alerta de antes e o de agora: quem chama abre ou fecha o caso. */
  async finishRound(round: {
    found: MissedStripeEvents;
    settled: string[];
    failed: string[];
  }): Promise<{ before: StripeWatchAlert | null; alert: StripeWatchAlert | null }> {
    const now = this.now();
    const { found } = round;
    const state = await this.monitor.getWatch();
    const settled = new Set(round.settled);
    const failed = new Set(round.failed);
    const left = found.events.filter(({ event }) => !settled.has(event.id));
    // Sem tempo de tentar: o que já esperava continua esperando, e a próxima busca recomeça do primeiro novo.
    const isRetry = (event: VerifiedWebhookEvent) =>
      state?.unsettled.some(({ id }) => id === event.id) ?? false;
    const unsettled = left
      .filter(({ event }) => failed.has(event.id) || isRetry(event))
      .map(({ event, received }) => toUnsettledStripeEvent(event, received));
    const skipped = left.find(({ event }) => !failed.has(event.id) && !isRetry(event));
    const { silentSince, alert } = evaluateStripeWatch({
      nowMs: now.getTime(),
      lastReceivedAt: await this.log.getLastReceivedAt(),
      silentSince: state?.silentSince ?? null,
      undelivered: found.events
        .filter(({ received }) => !received)
        .map(({ event }) => createdAtOf(event)),
      unsettled,
    });
    const before = state?.alert ?? null;
    const next = alert && { ...alert, caseId: before?.caseId ?? null };
    await this.monitor.saveWatch({
      coveredUntil: skipped ? createdAtOf(skipped.event) : found.coveredUntil,
      checkedAt: now.toISOString(),
      unsettled,
      silentSince,
      alert: next,
    });
    return { before, alert: next };
  }

  async attachCase(caseId: string): Promise<void> {
    const state = await this.monitor.getWatch();
    if (!state?.alert) return;
    await this.monitor.saveWatch({ ...state, alert: { ...state.alert, caseId } });
  }

  async getSummary(): Promise<StripeWatchSummary> {
    const nowMs = this.now().getTime();
    const [state, lastReceivedAt, failuresLastHour, recoveredPurchases] = await Promise.all([
      this.monitor.getWatch(),
      this.log.getLastReceivedAt(),
      this.log.countProblemsSince(new Date(nowMs - HOUR_MS).toISOString()),
      this.log.countRecoveredPurchasesSince(new Date(nowMs - DAY_MS).toISOString()),
    ]);
    return {
      checkedAt: state?.checkedAt ?? null,
      lastReceivedAt,
      failuresLastHour,
      waitingPurchases: (state?.unsettled ?? []).filter(({ type }) => type === PURCHASE_PAID)
        .length,
      recoveredPurchases,
      alert: state?.alert ?? null,
    };
  }
}
