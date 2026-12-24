import type { Response } from 'express';
import { informRefundPixKeyApplicationUseCase } from '../../../application/usecases/refunds/informRefundPixKeyApplicationUseCase';
import { CaseworkError } from '../../../domain/casework';
import { listMyRefundRecoveriesUseCase, PaymentDomainError } from '../../../domain/payment';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { sendError } from '../../../infrastructure/http/sendError';
import { RefundPixKeySchema, RefundRecoveryParamsSchema } from './schemas/refundRecoverySchemas';

function handleError(res: Response, error: unknown, operation: string): Response {
  if (error instanceof PaymentDomainError) {
    return sendError(res, error.statusCode, error.code, error.message);
  }
  if (error instanceof CaseworkError) {
    return sendError(res, error.status, error.code, error.message);
  }
  console.error(
    { domain: 'payment', operation: `refundRecoveries.${operation}` },
    'Falha no reembolso recusado',
    error instanceof Error ? error.name : 'unknown'
  );
  return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível concluir.');
}

/** Reembolso que não chegou, para quem comprou (D56, telas r1 a r3). */
export class RefundRecoveryController {
  static async listMine(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const uid = req.user?.uid;
    if (!uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Faça login.');
    try {
      const data = await listMyRefundRecoveriesUseCase(uid);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json({ data });
    } catch (error) {
      return handleError(res, error, 'listMine');
    }
  }

  static async informPixKey(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const uid = req.user?.uid;
    if (!uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Faça login.');
    const params = RefundRecoveryParamsSchema.safeParse(req.params);
    const body = RefundPixKeySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Confira a chave Pix.');
    }
    try {
      const data = await informRefundPixKeyApplicationUseCase(uid, params.data.id, body.data);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json({ data });
    } catch (error) {
      return handleError(res, error, 'informPixKey');
    }
  }
}
