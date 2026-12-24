import { type NextFunction, type Response, Router } from 'express';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { rateLimitByUser } from '../../../infrastructure/http/rateLimitByUser';
import { RefundRecoveryController } from './refundRecoveryController';

const HOUR = 60 * 60_000;

// Diz para onde o dinheiro vai: token revogado é recusado (AGENTS.md §7.3).
function verifyAuthTokenStrict(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return verifyAuthToken(req, res, next, { checkRevoked: true });
}

export const refundRecoveryRouter = Router();
refundRecoveryRouter.get('/mine', verifyAuthToken, RefundRecoveryController.listMine);
refundRecoveryRouter.post(
  '/:id/pix-key',
  verifyAuthTokenStrict,
  rateLimitByUser('refund-pix-key', 10, HOUR),
  RefundRecoveryController.informPixKey
);
