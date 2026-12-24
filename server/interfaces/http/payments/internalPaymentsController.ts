import type { Request, Response } from 'express';
import { settleOverdueDisputesApplicationUseCase } from '../../../application/usecases/disputes/settleOverdueDisputesApplicationUseCase';
import { refreshPaymentAccountsApplicationUseCase } from '../../../application/usecases/paymentAccounts/refreshPaymentAccountsApplicationUseCase';
import { runPaymentCheckApplicationUseCase } from '../../../application/usecases/paymentChecks/runPaymentCheckApplicationUseCase';
import { watchStripeEventsApplicationUseCase } from '../../../application/usecases/stripeEvents/watchStripeEventsApplicationUseCase';
import { eraseExpiredRefundPixKeysUseCase } from '../../../domain/payment';
import { sendError } from '../../../infrastructure/http/sendError';

function logFailure(operation: string, error: unknown): void {
  console.error(
    { domain: 'payment', operation },
    'Falha na rotina dos pagamentos',
    error instanceof Error ? error.name : 'unknown'
  );
}

/**
 * Partes da rotina diária, na ordem: a chave Pix some 30 dias depois do envio (AGENTS.md §7.6); a
 * contestação perdida em que o parceiro não respondeu a tempo termina; o Stripe é comparado com o app; e as
 * contas de recebimento são conferidas (D56).
 */
const DAILY = {
  erasedKeys: eraseExpiredRefundPixKeysUseCase,
  disputes: settleOverdueDisputesApplicationUseCase,
  check: runPaymentCheckApplicationUseCase,
  accounts: refreshPaymentAccountsApplicationUseCase,
};

/** Rotinas dos pagamentos chamadas pelas Cloud Functions (`X-Internal-Job-Key`). */
export class InternalPaymentsController {
  /** Uma parte com erro não impede as outras. */
  static async daily(_req: Request, res: Response): Promise<Response> {
    const data: Record<string, unknown> = {};
    let failed = false;
    for (const [part, run] of Object.entries(DAILY)) {
      try {
        data[part] = await run();
      } catch (error) {
        failed = true;
        logFailure(`payments.daily.${part}`, error);
      }
    }
    // 500 de propósito: o Scheduler registra a falha e a rodada seguinte tenta de novo.
    return failed
      ? sendError(res, 500, 'PAYMENTS_DAILY_FAILED', 'Falha na rotina diária dos pagamentos.')
      : res.status(200).json({ data });
  }

  /** Vigia dos avisos do Stripe, a cada 5 minutos (D56). */
  static async webhookWatch(_req: Request, res: Response): Promise<Response> {
    try {
      const data = await watchStripeEventsApplicationUseCase();
      return res.status(200).json({ data });
    } catch (error) {
      logFailure('payments.webhookWatch', error);
      return sendError(res, 500, 'WEBHOOK_WATCH_FAILED', 'Falha ao buscar os avisos do Stripe.');
    }
  }
}
