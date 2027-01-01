import { payoutService } from '../factory';
import type { PayoutEntry } from '../types/payoutEntry';

/** Venda reagendada: o prazo do repasse acompanha a nova data (D16, 4A). */
export function reschedulePayoutUseCase(
  referenceType: string,
  referenceId: string,
  service: { startsAt: string; endsAt: string }
): Promise<PayoutEntry | null> {
  return payoutService.reschedule(referenceType, referenceId, service);
}
