import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/kernel/timeZones';
import type { PaymentMonitorRepositoryPort } from '../ports/paymentMonitorRepositoryPort';
import type { ProviderActivityPort } from '../ports/providerActivityPort';
import type {
  PaymentCheckDay,
  ProviderPayment,
  ProviderRefundActivity,
} from '../types/paymentMonitor';

const DAY_MS = 24 * 60 * 60_000;
/** Um pagamento de agora ainda pode estar no caminho normal, pelo webhook. */
const SETTLE_MS = 15 * 60_000;
/** Dias parados entram de uma vez, até uma semana. */
const MAX_LOOKBACK_MS = 7 * DAY_MS;

export interface PaymentActivity {
  coveredUntil: string;
  payments: ProviderPayment[];
  /** Devoluções concluídas que não saíram do app. */
  outsideRefunds: ProviderRefundActivity[];
}

const isOutside = ({ metadata }: ProviderRefundActivity): boolean =>
  !metadata.referenceType && !metadata.refundId;

/** Conferência do dia (D56): o que entrou e saiu no Stripe desde a última vez, e o que ela encontrou. */
export class PaymentCheckService {
  constructor(
    private readonly monitor: PaymentMonitorRepositoryPort,
    private readonly activity: ProviderActivityPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  async listNewActivity(): Promise<PaymentActivity> {
    const nowMs = this.now().getTime();
    const [last] = await this.monitor.listChecks(1);
    const to = Math.floor((nowMs - SETTLE_MS) / 1000) * 1000;
    const from = Math.max(
      last ? Date.parse(last.coveredUntil) : nowMs - DAY_MS,
      nowMs - MAX_LOOKBACK_MS
    );
    if (to <= from) {
      return { coveredUntil: new Date(from).toISOString(), payments: [], outsideRefunds: [] };
    }
    const period = { from: new Date(from), to: new Date(to) };
    const [payments, refunds] = await Promise.all([
      this.activity.listPayments(period),
      this.activity.listRefunds(period),
    ]);
    return {
      coveredUntil: period.to.toISOString(),
      payments,
      outsideRefunds: refunds.filter((item) => item.status === 'succeeded' && isOutside(item)),
    };
  }

  /** Só chamado com tudo conferido: uma rodada que falhou recomeça do mesmo ponto. */
  record(
    round: Pick<PaymentCheckDay, 'coveredUntil' | 'payments' | 'corrected' | 'casesOpened'>
  ): Promise<PaymentCheckDay> {
    const finishedAt = this.now().toISOString();
    const day = zonedDayKey(finishedAt, PLATFORM_TIME_ZONE);
    return this.monitor.updateCheck(day, (current) => ({
      day,
      finishedAt,
      coveredUntil: round.coveredUntil,
      payments: (current?.payments ?? 0) + round.payments,
      corrected: (current?.corrected ?? 0) + round.corrected,
      casesOpened: (current?.casesOpened ?? 0) + round.casesOpened,
    }));
  }

  listDays(limit: number): Promise<PaymentCheckDay[]> {
    return this.monitor.listChecks(limit);
  }
}
