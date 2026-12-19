import type { Response } from 'express';
import { currentLogContext } from '../logging/structuredLog';

/**
 * Formato único de erro (AGENTS.md §10.2): `code` estável, mensagem segura e o `requestId` da
 * requisição, com o qual o suporte acha o log a partir do erro que a pessoa viu.
 */
export function sendError(res: Response, status: number, code: string, message: string): Response {
  const requestId = currentLogContext()?.requestId;
  return res.status(status).json({ error: { code, message, ...(requestId ? { requestId } : {}) } });
}
