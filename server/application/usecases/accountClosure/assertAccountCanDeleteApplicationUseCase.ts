import { hasOpenRefundRecoveryUseCase } from '../../../domain/payment';
import {
  AccountClosureBlockedError,
  type AccountClosureBlocker,
} from './accountClosureBlockedError';
import { listAccountClosureBlockersApplicationUseCase } from './listAccountClosureBlockersApplicationUseCase';

/**
 * Excluir a conta apaga também quem comprou: além das vendas do parceiro, espera o reembolso que ainda não
 * chegou, porque depois não haveria a quem devolver (D56).
 */
export async function assertAccountCanDeleteApplicationUseCase(
  uid: string,
  deps: {
    listSalesBlockers: (uid: string) => Promise<AccountClosureBlocker[]>;
    hasOpenRefund: (uid: string) => Promise<boolean>;
  } = {
    listSalesBlockers: (id) => listAccountClosureBlockersApplicationUseCase(id),
    hasOpenRefund: (id) => hasOpenRefundRecoveryUseCase(id),
  }
): Promise<void> {
  const [sales, refund] = await Promise.all([deps.listSalesBlockers(uid), deps.hasOpenRefund(uid)]);
  const blockers: AccountClosureBlocker[] = refund ? [...sales, 'refunds'] : sales;
  if (blockers.length > 0) throw new AccountClosureBlockedError(blockers);
}
