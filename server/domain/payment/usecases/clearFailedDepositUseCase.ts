import { paymentAccountService } from '../factory';

export function clearFailedDepositUseCase(accountKey: string, lastPayoutId: string): Promise<void> {
  return paymentAccountService.clearFailedDeposit(accountKey, lastPayoutId);
}
