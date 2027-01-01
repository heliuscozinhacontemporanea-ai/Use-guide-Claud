import type { Request, Response } from 'express';
import { releaseDuePayoutsApplicationUseCase } from '../../../application/usecases/payouts/releaseDuePayoutsApplicationUseCase';

/** Jobs internos do repasse (Cloud Scheduler, `X-Internal-Job-Key`). */
export class InternalPayoutsController {
  static async release(_req: Request, res: Response): Promise<Response> {
    try {
      return res.status(200).json({ data: await releaseDuePayoutsApplicationUseCase() });
    } catch (error) {
      console.error({ domain: 'payment', operation: 'payout.releaseJob' }, 'falhou', {
        name: error instanceof Error ? error.name : 'unknown',
      });
      // 500 de propósito: o Scheduler registra a falha e a próxima rodada tenta de novo.
      return res
        .status(500)
        .json({ error: { code: 'PAYOUT_RELEASE_FAILED', message: 'Falha ao liberar repasses.' } });
    }
  }
}
