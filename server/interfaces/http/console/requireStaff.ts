import type { NextFunction, Response } from 'express';
import {
  resolveStaffActorUseCase,
  StaffError,
  type StaffPermission,
  type StaffStage,
} from '../../../domain/staff';
import { FirebaseStaffTokenVerifier } from '../../../infrastructure/auth/adapters/firebaseStaffTokenVerifier';
import { extractBearerToken } from '../../../infrastructure/auth/authMiddleware';
import type { StaffTokenVerifier } from '../../../infrastructure/auth/ports/staffTokenVerifier';
import { staffSessionCode } from '../../../infrastructure/crypto/staffSessionCode';
import { StaffTenantNotConfiguredError } from '../../../infrastructure/firebase/staffTenant';
import { setRequestSession } from '../../../infrastructure/http/requestOrigin';
import { type StaffRequest, sendError } from './consoleHttp';

let verifier: StaffTokenVerifier = new FirebaseStaffTokenVerifier();

export function setStaffTokenVerifier(next: StaffTokenVerifier): void {
  verifier = next;
}

export function resetStaffTokenVerifier(): void {
  verifier = new FirebaseStaffTokenVerifier();
}

/**
 * Porta de toda rota do console (D44): token do locatário da equipe com `checkRevoked`, segunda etapa,
 * primeiro acesso em dia e a permissão da rota. O App Check vem antes, no `/api` inteiro.
 */
export function requireStaff(requirement: StaffStage | StaffPermission) {
  return async (req: StaffRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) return sendError(res, 401, 'UNAUTHENTICATED', 'Entre com a conta da equipe.');
    let claims: Awaited<ReturnType<StaffTokenVerifier['verify']>>;
    try {
      claims = await verifier.verify(token);
    } catch (error) {
      if (error instanceof StaffTenantNotConfiguredError) {
        return sendError(res, 503, 'STAFF_UNAVAILABLE', 'Console da equipe indisponível.');
      }
      return sendError(res, 401, 'UNAUTHENTICATED', 'Sessão inválida ou encerrada.');
    }
    setRequestSession(staffSessionCode(claims.uid, claims.authTime));
    try {
      req.staff = await resolveStaffActorUseCase(claims, requirement);
      return next();
    } catch (error) {
      if (error instanceof StaffError)
        return sendError(res, error.status, error.code, error.message);
      console.error(
        { domain: 'console', operation: 'requireStaff' },
        'Falha ao montar a pessoa da equipe',
        error instanceof Error ? error.name : 'unknown'
      );
      return sendError(res, 503, 'STAFF_UNAVAILABLE', 'Console da equipe indisponível.');
    }
  };
}
