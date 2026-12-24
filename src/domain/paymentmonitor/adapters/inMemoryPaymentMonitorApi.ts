import type { PaymentMonitorApiPort } from '../ports/paymentMonitorApiPort';
import type { PaymentChecks, StripeWatch } from '../types/paymentMonitor';

/** Só para testes (AGENTS.md §2.2.7). */
export class InMemoryPaymentMonitorApi implements PaymentMonitorApiPort {
  failure: Error | null = null;
  reads = 0;
  checks: PaymentChecks = {
    today: {
      day: '2026-12-24',
      finishedAt: '2026-12-24T09:10:00.000Z',
      payments: 214,
      corrected: 1,
      casesOpened: 1,
    },
    days: [
      {
        day: '2026-12-23',
        finishedAt: '2026-12-23T09:10:00.000Z',
        payments: 198,
        corrected: 0,
        casesOpened: 0,
      },
      {
        day: '2026-12-22',
        finishedAt: '2026-12-22T09:10:00.000Z',
        payments: 1,
        corrected: 1,
        casesOpened: 2,
      },
    ],
    cases: [
      { id: 'case-9', topic: 'refund_outside_app', code: 'UG-4HQP-2C9T', amountMinor: 8_300 },
    ],
  };
  watch: StripeWatch = {
    checkedAt: '2026-12-24T13:30:00.000Z',
    lastReceivedAt: '2026-12-24T13:28:00.000Z',
    failuresLastHour: 0,
    waitingPurchases: 0,
    recoveredPurchases: 0,
    alert: null,
  };

  async getChecks(): Promise<PaymentChecks> {
    this.reads += 1;
    if (this.failure) throw this.failure;
    return this.checks;
  }

  async getStripeWatch(): Promise<StripeWatch> {
    this.reads += 1;
    if (this.failure) throw this.failure;
    return this.watch;
  }
}
