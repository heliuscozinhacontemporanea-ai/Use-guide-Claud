import type { Request, Response } from 'express';
import { requestSignInCodeApplicationUseCase } from '../../../application/usecases/signIn/requestSignInCodeApplicationUseCase';
import { enterWithSignInCodeUseCase, SignInError } from '../../../domain/users';
import { sendError } from '../../../infrastructure/http/sendError';
import { confirmSignInCodeSchema, requestSignInCodeSchema } from './schemas/signInCodeSchemas';

/** Entrada com código por e-mail (D56): rotas abertas, sem conta. */
export class SignInCodeController {
  static async request(req: Request, res: Response) {
    const parsed = requestSignInCodeSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
    try {
      const data = await requestSignInCodeApplicationUseCase(parsed.data);
      return res.status(201).json({ data });
    } catch (error) {
      return fail(res, 'request', error);
    }
  }

  /** Código errado é resposta da conferência (200 com `status`), não falha da requisição. */
  static async confirm(req: Request, res: Response) {
    const parsed = confirmSignInCodeSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
    try {
      const data = await enterWithSignInCodeUseCase(parsed.data);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ data });
    } catch (error) {
      return fail(res, 'confirm', error);
    }
  }
}

function fail(res: Response, operation: string, error: unknown) {
  if (error instanceof SignInError) return sendError(res, error.status, error.code, error.message);
  console.error({ domain: 'users', operation: `signInCode.${operation}` }, 'falhou', {
    name: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno do servidor.');
}
