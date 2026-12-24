import { settleDepositCaseUseCase } from '../../../domain/casework';
import { clearFailedDepositUseCase, type PaymentAccountFollowUp } from '../../../domain/payment';
import { notifyAccountDue } from './paymentAccountNotices';

/**
 * Depois de conferir uma conta no Stripe (D56): avisa o parceiro do que falta enviar e, com a conta bancária
 * corrigida, encerra o caso do depósito devolvido. Repetir não muda nada.
 */
export async function followUpPaymentAccount(account: PaymentAccountFollowUp): Promise<void> {
  const { accountKey, deposit } = account;
  const lastPayoutId = deposit?.payoutIds.at(-1);
  if (deposit?.corrected && lastPayoutId) {
    await settleDepositCaseUseCase(accountKey);
    await clearFailedDepositUseCase(accountKey, lastPayoutId);
  }
  await notifyAccountDue(account);
}
