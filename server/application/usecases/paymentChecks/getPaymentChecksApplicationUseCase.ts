import { listOpenPaymentCheckCasesUseCase, type SupportCase } from '../../../domain/casework';
import { listPaymentChecksUseCase, type PaymentCheckDay } from '../../../domain/payment';
import type { StaffActor } from '../../../domain/staff';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/kernel/timeZones';
import { caseAgentOf } from '../support/desk/caseAccess';

const DAYS_SHOWN = 7;

export interface PaymentChecks {
  /** `null`: a conferência de hoje ainda não terminou. */
  today: PaymentCheckDay | null;
  days: PaymentCheckDay[];
  /** Achados à espera de decisão, das filas que a pessoa vê. */
  cases: SupportCase[];
}

export async function getPaymentChecksApplicationUseCase(
  actor: StaffActor,
  now: Date = new Date()
): Promise<PaymentChecks> {
  const [checks, cases] = await Promise.all([
    listPaymentChecksUseCase(DAYS_SHOWN + 1),
    listOpenPaymentCheckCasesUseCase(caseAgentOf(actor), [
      'refund_outside_app',
      'payment_unmatched',
      'stripe_fees',
    ]),
  ]);
  const day = zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE);
  return {
    today: checks.find((check) => check.day === day) ?? null,
    days: checks.filter((check) => check.day !== day).slice(0, DAYS_SHOWN),
    cases,
  };
}
