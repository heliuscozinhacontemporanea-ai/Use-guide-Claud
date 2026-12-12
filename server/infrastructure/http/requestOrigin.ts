import { AsyncLocalStorage } from 'node:async_hooks';
import { isIP } from 'node:net';
import type { NextFunction, Request, Response } from 'express';
import { deviceFromUserAgent } from './userAgent';

/**
 * De onde veio a requisição, para a Auditoria (D44, decisão 5 da fase 0b). O IP é dado Confidencial
 * (§7.6): fica só no registro e nunca vai para log. A sessão entra depois do login (`requireStaff`).
 */
export interface RequestOrigin {
  ip: string | null;
  device: string | null;
  session: string | null;
}

const storage = new AsyncLocalStorage<RequestOrigin>();

export function runWithRequestOrigin<T>(
  origin: { ip: string | null; device: string | null },
  fn: () => T
): T {
  return storage.run({ ...origin, session: null }, fn);
}

export function currentRequestOrigin(): RequestOrigin | undefined {
  const origin = storage.getStore();
  return origin ? { ...origin } : undefined;
}

/** Código da sessão de quem entrou; fora de uma requisição, não faz nada. */
export function setRequestSession(session: string): void {
  const origin = storage.getStore();
  if (origin) origin.session = session;
}

/**
 * IP de `req.ip`, já resolvido pelo `trust proxy` do servidor (§7.4). IPv4 mapeado em IPv6
 * (`::ffff:a.b.c.d`) vira IPv4; o que não for IP vira `null`.
 */
export function clientIp(raw: string | undefined): string | null {
  const ip = raw?.trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '');
  return ip && isIP(ip) ? ip : null;
}

/** Guarda IP e aparelho da requisição para quem registra na Auditoria. */
export function captureRequestOrigin(req: Request, _res: Response, next: NextFunction): void {
  runWithRequestOrigin(
    { ip: clientIp(req.ip), device: deviceFromUserAgent(req.get('user-agent')) },
    next
  );
}
