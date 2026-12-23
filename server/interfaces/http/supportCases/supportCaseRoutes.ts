import { type NextFunction, type Response, Router } from 'express';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { rateLimitByUser } from '../../../infrastructure/http/rateLimitByUser';
import { SupportCaseController } from './supportCaseController';

const HOUR = 60 * 60_000;

// Devolver entrega o ingresso a outra pessoa: token revogado é recusado (AGENTS.md §7.3).
function verifyAuthTokenStrict(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return verifyAuthToken(req, res, next, { checkRevoked: true });
}

export const supportCaseRouter = Router();
// A causa pode consultar o Stripe quando o pagamento está em confirmação: limite por conta (§7.4).
supportCaseRouter.post(
  '/diagnoses',
  verifyAuthToken,
  rateLimitByUser('support-diagnosis', 60, HOUR),
  SupportCaseController.diagnose
);
supportCaseRouter.get('/', verifyAuthToken, SupportCaseController.list);
supportCaseRouter.post(
  '/',
  verifyAuthToken,
  rateLimitByUser('support-open', 20, HOUR),
  SupportCaseController.open
);
supportCaseRouter.get('/:id', verifyAuthToken, SupportCaseController.conversation);
supportCaseRouter.post(
  '/:id/messages',
  verifyAuthToken,
  rateLimitByUser('support-message', 60, HOUR),
  SupportCaseController.write
);
supportCaseRouter.post('/:id/return', verifyAuthTokenStrict, SupportCaseController.returnTicket);
