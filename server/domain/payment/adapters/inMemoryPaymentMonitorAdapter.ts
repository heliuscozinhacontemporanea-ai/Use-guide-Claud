import type { PaymentMonitorRepositoryPort } from '../ports/paymentMonitorRepositoryPort';
import type { PaymentCheckDay, StripeWatchState } from '../types/paymentMonitor';

/** Só para testes (AGENTS.md §2.2 item 7). */
export class InMemoryPaymentMonitorAdapter implements PaymentMonitorRepositoryPort {
  watch: StripeWatchState | null = null;
  readonly checks = new Map<string, PaymentCheckDay>();

  async getWatch(): Promise<StripeWatchState | null> {
    return this.watch;
  }

  async saveWatch(state: StripeWatchState): Promise<void> {
    this.watch = state;
  }

  async listChecks(limit: number): Promise<PaymentCheckDay[]> {
    return [...this.checks.values()].sort((a, b) => b.day.localeCompare(a.day)).slice(0, limit);
  }

  async updateCheck(
    day: string,
    change: (current: PaymentCheckDay | null) => PaymentCheckDay
  ): Promise<PaymentCheckDay> {
    const next = change(this.checks.get(day) ?? null);
    this.checks.set(day, next);
    return next;
  }
}
