import { type NextFunction, type Response, Router } from 'express';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { rateLimitByUser } from '../../../infrastructure/http/rateLimitByUser';
import { TicketOrderPaymentController } from './ticketOrderPaymentController';

const router = Router();
const TEN_MINUTES = 10 * 60_000;

// Operações com dinheiro recusam token revogado (AGENTS.md §7.3 item 3).
function verifyAuthTokenStrict(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return verifyAuthToken(req, res, next, { checkRevoked: true });
}

router.post(
  '/orders',
  verifyAuthTokenStrict,
  rateLimitByUser('ticket-order', 30, TEN_MINUTES),
  TicketOrderPaymentController.createOrder
);
router.post(
  '/orders/:id/payment-intent',
  verifyAuthTokenStrict,
  rateLimitByUser('ticket-payment', 30, TEN_MINUTES),
  TicketOrderPaymentController.createOrderPaymentIntent
);
router.post(
  '/orders/:id/pay',
  verifyAuthTokenStrict,
  rateLimitByUser('purchase-pay', 30, TEN_MINUTES),
  TicketOrderPaymentController.pay
);
router.post(
  '/orders/:id/confirm-return',
  verifyAuthToken,
  rateLimitByUser('ticket-payment-return', 30, TEN_MINUTES),
  TicketOrderPaymentController.confirmOrderPaymentReturn
);
// A tela do resultado consulta a cada 3 s nos 2 primeiros minutos e a cada 10 s depois: até 88 em 10 min.
router.get(
  '/orders/:id/payment-status',
  verifyAuthToken,
  rateLimitByUser('payment-status', 180, TEN_MINUTES),
  TicketOrderPaymentController.getPaymentStatus
);
router.post(
  '/orders/:id/expire',
  verifyAuthToken,
  rateLimitByUser('ticket-expire', 30, TEN_MINUTES),
  TicketOrderPaymentController.expireOrder
);
router.post(
  '/orders/:id/refund',
  verifyAuthTokenStrict,
  rateLimitByUser('ticket-refund', 30, TEN_MINUTES),
  TicketOrderPaymentController.requestRefund
);

export default router;
