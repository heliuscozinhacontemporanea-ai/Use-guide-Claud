import { refreshPaymentAccountsUseCase } from '../../../domain/payment';
import { followUpPaymentAccount } from './followUpPaymentAccount';

/**
 * Job do dia (D56): repete o aviso da pendência 3 dias antes e na véspera e encerra o que já foi corrigido,
 * mesmo que o aviso do Stripe tenha se perdido.
 */
export async function refreshPaymentAccountsApplicationUseCase(): Promise<number> {
  const accounts = await refreshPaymentAccountsUseCase();
  for (const account of accounts) {
    // Uma conta com problema não pode segurar o aviso das outras: ela volta na rodada seguinte.
    await followUpPaymentAccount(account).catch((error: unknown) => {
      console.error(
        { domain: 'payment', operation: 'paymentAccount.followUp' },
        'Conta de recebimento sem acompanhamento nesta rodada',
        error instanceof Error ? error.name : 'unknown'
      );
    });
  }
  return accounts.length;
}
