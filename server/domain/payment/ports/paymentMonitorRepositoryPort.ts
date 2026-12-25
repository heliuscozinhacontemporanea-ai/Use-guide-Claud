import type { PaymentCheckDay, StripeWatchState } from '../types/paymentMonitor';

export interface PaymentMonitorRepositoryPort {
  getWatch(): Promise<StripeWatchState | null>;
  saveWatch(state: StripeWatchState): Promise<void>;
  /** Dias conferidos, do mais novo para o mais antigo. */
  listChecks(limit: number): Promise<PaymentCheckDay[]>;
  /** `change` recebe o que o dia já tem: a conferência pode rodar de novo no mesmo dia. */
  updateCheck(
    day: string,
    change: (current: PaymentCheckDay | null) => PaymentCheckDay
  ): Promise<PaymentCheckDay>;
}
