import { type Request, type Response, Router } from 'express';
import { rateLimitByIp } from '../../../infrastructure/http/rateLimitByIp';
import { sendError } from '../../../infrastructure/http/sendError';
import { platformFeeConfigOrNull } from '../../../shared/kernel/platformFees';

const TEN_MINUTES = 10 * 60_000;

/** Tabela de taxas (D57), pública: o app soma ao preço do anúncio. A compra refaz a conta no servidor. */
export function getFees(_req: Request, res: Response): Response {
  const fees = platformFeeConfigOrNull();
  if (!fees) {
    return sendError(res, 503, 'SERVICE_UNAVAILABLE', 'Taxas indisponíveis no momento.');
  }
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  return res.status(200).json({ data: fees });
}

export const feesRouter = Router();
feesRouter.get('/', rateLimitByIp('fees', 120, TEN_MINUTES), getFees);
