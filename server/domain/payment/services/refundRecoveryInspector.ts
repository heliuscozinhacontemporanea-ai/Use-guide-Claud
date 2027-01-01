import { recoveryNotFound } from '../errors/refundRecoveryErrors';
import type { PaymentGatewayPort, ProviderRefund } from '../ports/paymentGatewayPort';
import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type { TransactionRepositoryPort } from '../ports/transactionRepositoryPort';
import type { RefundRecovery, RefundRecoveryChecks } from '../types/refundRecovery';
import { alreadyReturnedMinor, findSentRefund } from '../utils/refundRecoveryRules';

export const RECOVERY_LIST_LIMIT = 50;

export interface RefundInspection {
  checks: RefundRecoveryChecks;
  /** Reembolso deste mesmo pedido que o Stripe já aceitou. */
  sent: ProviderRefund | undefined;
}

/** Leitura e conferência de um reembolso recusado: o que o Stripe e os outros reembolsos dizem agora. */
export class RefundRecoveryInspector {
  constructor(
    private readonly recoveries: RefundRecoveryRepositoryPort,
    private readonly gateway: Pick<PaymentGatewayPort, 'listRefunds'>,
    private readonly transactions: Pick<TransactionRepositoryPort, 'getTransaction'>
  ) {}

  async required(id: string): Promise<RefundRecovery> {
    const recovery = await this.recoveries.get(id);
    if (!recovery) throw recoveryNotFound();
    return recovery;
  }

  async change(
    id: string,
    update: (current: RefundRecovery) => RefundRecovery | null
  ): Promise<RefundRecovery> {
    const recovery = await this.recoveries.upsert(id, (current) => {
      if (!current) throw recoveryNotFound();
      return update(current);
    });
    if (!recovery) throw recoveryNotFound();
    return recovery;
  }

  async inspect(recovery: RefundRecovery): Promise<RefundInspection> {
    const [refunds, recoveries, transaction] = await Promise.all([
      this.gateway.listRefunds(recovery.paymentIntentId),
      this.recoveries.listByPayment(recovery.paymentIntentId, RECOVERY_LIST_LIMIT),
      this.transactions.getTransaction(recovery.paymentIntentId),
    ]);
    const sent = findSentRefund(recovery, refunds);
    const failed = refunds.filter((refund) => recovery.failedRefundIds.includes(refund.id));
    // Sem reembolso criado no Stripe, o dinheiro nunca saiu do saldo.
    const returnedToBalance =
      recovery.returnedToBalance ||
      (recovery.failedRefundIds.length === 0 && !sent) ||
      failed.some((refund) => refund.returnedToBalance);
    const returnedMinor = alreadyReturnedMinor(recovery, { refunds, recoveries });
    // Somado ao que já voltou, não passa do que o comprador pagou.
    const fits = returnedMinor + recovery.amountMinor <= (transaction?.amountMinor ?? 0);
    return {
      sent,
      checks: {
        alreadyReturnedMinor: returnedMinor,
        returnedToBalance,
        noOtherRefund: !sent && fits,
        notDisputed: transaction?.status !== 'disputed',
      },
    };
  }
}
