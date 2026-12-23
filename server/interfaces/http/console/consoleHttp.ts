import type { NextFunction, Request, Response } from 'express';
import { AuditError } from '../../../domain/audit';
import { BookingDomainError } from '../../../domain/bookings';
import { CaseworkError } from '../../../domain/casework';
import { PaymentDomainError } from '../../../domain/payment';
import { type StaffActor, StaffError } from '../../../domain/staff';
import { ticketingHttpError } from '../../../domain/ticketing';
import { UsernameError } from '../../../domain/users';
import { consumeRateLimit } from '../../../infrastructure/firebase/firestoreRateLimiter';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

export interface StaffRequest extends Request {
  staff?: StaffActor;
}

/** Formato único de erro (§10.2), com o `requestId` para o suporte achar o registro. */
export function sendError(res: Response, status: number, code: string, message: string): Response {
  const requestId = currentLogContext()?.requestId;
  return res.status(status).json({ error: { code, message, ...(requestId ? { requestId } : {}) } });
}

export class ValidationFailed extends Error {}

export function parse<T>(
  schema: { safeParse: (value: unknown) => { success: boolean; data?: T } },
  value: unknown
): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success || parsed.data === undefined) throw new ValidationFailed();
  return parsed.data;
}

function sendConsoleError(res: Response, error: unknown, operation: string): Response {
  if (error instanceof ValidationFailed) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
  }
  if (error instanceof StaffError) return sendError(res, error.status, error.code, error.message);
  if (error instanceof CaseworkError)
    return sendError(res, error.status, error.code, error.message);
  const ticketing = ticketingHttpError(error);
  if (ticketing) return sendError(res, ticketing.status, ticketing.code, ticketing.message);
  if (error instanceof BookingDomainError || error instanceof PaymentDomainError) {
    return sendError(res, error.statusCode, error.code, error.message);
  }
  if (error instanceof AuditError) return sendError(res, 400, error.code, error.message);
  if (error instanceof UsernameError) {
    const notFound = error.code === 'USERNAME_NOT_FOUND';
    return sendError(res, notFound ? 404 : 400, error.code, error.message);
  }
  console.error(
    { domain: 'console', operation },
    'Falha no console da equipe',
    error instanceof Error ? error.name : 'unknown'
  );
  return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível concluir.');
}

type StaffHandler<T> = (actor: StaffActor, req: StaffRequest) => Promise<T> | T;

/** Rota depois do `requireStaff`: sem cache e com o formato único de erro. */
export function handleStaff<T>(operation: string, status: number, run: StaffHandler<T>) {
  return async (req: StaffRequest, res: Response): Promise<Response> => {
    const actor = req.staff;
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Entre com a conta da equipe.');
    try {
      const data = await run(actor, req);
      res.setHeader('Cache-Control', 'private, no-store');
      return status === 204 ? res.status(204).end() : res.status(status).json({ data });
    } catch (error) {
      return sendConsoleError(res, error, operation);
    }
  };
}

/** Rota aberta (aceitar convite): mesmo formato, sem pessoa da equipe. */
export function handlePublic<T>(
  operation: string,
  status: number,
  run: (req: Request) => Promise<T>
) {
  return async (req: Request, res: Response): Promise<Response> => {
    try {
      const data = await run(req);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(status).json({ data });
    } catch (error) {
      return sendConsoleError(res, error, operation);
    }
  };
}

/** Limite por pessoa da equipe (§7.4), em armazenamento compartilhado. */
export function rateLimitByStaff(name: string, limit: number, windowMs: number) {
  return async (req: StaffRequest, res: Response, next: NextFunction) => {
    const uid = req.staff?.member.uid;
    if (!uid) return next();
    const allowed = await consumeRateLimit(`${name}:staff:${uid}`, limit, windowMs).catch(
      () => true
    );
    if (allowed) return next();
    return sendError(
      res,
      429,
      'RATE_LIMITED',
      'Muitas tentativas. Tente de novo em alguns minutos.'
    );
  };
}
