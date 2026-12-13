import type { Request, Response } from 'express';
import { closeEndedStaffGrantsApplicationUseCase } from '../../../application/usecases/console/closeEndedStaffGrantsApplicationUseCase';

// Chamado pelo job diário closeStaffReviews; a chave já foi conferida por verifyInternalJobKey.
// O acesso já terminou na hora certa pelas datas; o job só grava o fim e o registro da Auditoria.
export class InternalConsoleController {
  static async closeReviews(_req: Request, res: Response): Promise<Response> {
    try {
      return res.status(200).json(await closeEndedStaffGrantsApplicationUseCase());
    } catch (error) {
      console.error(
        { domain: 'console', operation: 'review.close' },
        error instanceof Error ? error.name : 'UnknownError'
      );
      return res.status(500).json({
        error: { code: 'INTERNAL_ERROR', message: 'Erro interno ao encerrar a revisão.' },
      });
    }
  }
}
