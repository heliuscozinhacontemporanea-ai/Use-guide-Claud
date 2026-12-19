import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { sendError } from '../../../infrastructure/http/sendError';
import { ticketingHttpError } from '../errors/ticketingHttpError';

export { sendError };

export function getActor(req: AuthenticatedRequest) {
  return {
    uid: req.user?.uid || '',
    admin: req.user?.admin === true,
    role: req.user?.admin === true ? 'admin' : 'user',
    emailVerified: req.user?.emailVerified === true,
  };
}

export function handleTicketingError(res: Response, error: unknown): Response {
  const known = ticketingHttpError(error);
  if (known) return sendError(res, known.status, known.code, known.message);
  console.error({ domain: 'ticketing', operation: 'handleTicketingError' }, 'falhou', {
    name: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno no serviço de ingressos.');
}
