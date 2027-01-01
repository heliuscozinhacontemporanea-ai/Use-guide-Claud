import { getCaseDepositService } from '../factory';

/** A conta bancária foi corrigida: o caso da conta de recebimento termina sozinho. */
export function settleDepositCaseUseCase(accountKey: string): Promise<void> {
  return getCaseDepositService().settle(accountKey);
}
