import { debtService } from '../factory';

/** Falso quando a dívida já estava quitada. */
export function markAccountDebtPaidUseCase(
  debtId: string,
  paymentIntentId: string
): Promise<boolean> {
  return debtService.markPaid(debtId, paymentIntentId);
}
