import type { Response } from 'express';
import { listBuyerDisputesUseCase, listSellerDisputesUseCase } from '../../../domain/payment';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { sendError } from '../../../infrastructure/http/sendError';
import { PaymentDisputeListSchema } from './schemas/paymentDisputeSchemas';

/** Contestações de quem está no app (D56, telas d1 e t2): cada pessoa só lê as próprias. */
export class PaymentDisputeController {
  static async listMine(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const uid = req.user?.uid;
    if (!uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Faça login.');
    const query = PaymentDisputeListSchema.safeParse(req.query);
    if (!query.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Confira o pedido.');
    try {
      const data =
        query.data.role === 'buyer'
          ? await listBuyerDisputesUseCase(uid)
          : await listSellerDisputesUseCase(uid);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json({ data });
    } catch (error) {
      console.error(
        { domain: 'payment', operation: 'paymentDisputes.listMine' },
        'Falha ao listar contestações',
        error instanceof Error ? error.name : 'unknown'
      );
      return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível concluir.');
    }
  }
}
