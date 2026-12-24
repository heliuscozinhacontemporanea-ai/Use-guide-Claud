import type { Request, Response } from 'express';
import { settleOverdueDisputesApplicationUseCase } from '../../../application/usecases/disputes/settleOverdueDisputesApplicationUseCase';
import { refreshPaymentAccountsApplicationUseCase } from '../../../application/usecases/paymentAccounts/refreshPaymentAccountsApplicationUseCase';
import { eraseExpiredRefundPixKeysUseCase } from '../../../domain/payment';
import { sendError } from '../../../infrastructure/http/sendError';

/** Rotina diária dos pagamentos (Cloud Scheduler, `X-Internal-Job-Key`). */
export class InternalPaymentsController {
  /**
   * A chave Pix some 30 dias depois do envio (AGENTS.md §7.6), a contestação perdida em que o parceiro não
   * respondeu a tempo termina, e as contas de recebimento são conferidas no Stripe (D56).
   */
  static async daily(_req: Request, res: Response): Promise<Response> {
    try {
      const erasedKeys = await eraseExpiredRefundPixKeysUseCase();
      const disputes = await settleOverdueDisputesApplicationUseCase();
      const accounts = await refreshPaymentAccountsApplicationUseCase();
      return res.status(200).json({ data: { erasedKeys, disputes, accounts } });
    } catch (error) {
      console.error(
        { domain: 'payment', operation: 'payments.daily' },
        'Falha na rotina diária dos pagamentos',
        error instanceof Error ? error.name : 'unknown'
      );
      // 500 de propósito: o Scheduler registra a falha e a rodada seguinte tenta de novo.
      return sendError(res, 500, 'PAYMENTS_DAILY_FAILED', 'Falha na rotina diária dos pagamentos.');
    }
  }
}
