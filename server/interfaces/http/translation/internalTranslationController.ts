import type { Request, Response } from 'express';
import { translatePendingTextsApplicationUseCase } from '../../../application/usecases/translation/translatePendingTextsApplicationUseCase';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

/** Fila de tradução dos textos de quem vende (Cloud Scheduler, `X-Internal-Job-Key`). */
export class InternalTranslationController {
  static async run(_req: Request, res: Response): Promise<Response> {
    try {
      return res.status(200).json({ data: await translatePendingTextsApplicationUseCase() });
    } catch (error) {
      console.error({ domain: 'translation', operation: 'internalJobs.run' }, 'falhou', {
        name: error instanceof Error ? error.name : 'UnknownError',
      });
      const requestId = currentLogContext()?.requestId;
      // 500 de propósito: o Scheduler registra a falha e a próxima rodada tenta de novo.
      return res.status(500).json({
        error: {
          code: 'TRANSLATION_JOB_FAILED',
          message: 'Falha ao traduzir os textos.',
          ...(requestId ? { requestId } : {}),
        },
      });
    }
  }
}
