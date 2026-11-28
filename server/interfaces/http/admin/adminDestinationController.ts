import type { Response } from 'express';
import { GuideDomainError, setDestinationPhotoUseCase } from '../../../domain/guide';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import {
  AdminDestinationParamsSchema,
  AdminDestinationPhotoBodySchema,
} from './schemas/adminDestinationSchemas';

function sendError(res: Response, status: number, code: string, message: string): Response {
  return res.status(status).json({ error: { code, message } });
}

const STATUS_BY_CODE: Record<string, number> = { NOT_FOUND: 404, VALIDATION_ERROR: 400 };

/** Foto dos destinos com curadoria (D37 item 16). A rota já exige a claim de admin. */
export class AdminDestinationController {
  static async setPhoto(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const params = AdminDestinationParamsSchema.safeParse(req.params);
    const body = AdminDestinationPhotoBodySchema.safeParse(req.body);
    if (!params.success || !body.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Foto inválida.');
    }
    return AdminDestinationController.save(req, res, params.data.slug, body.data.imageUrl);
  }

  static async resetPhoto(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const params = AdminDestinationParamsSchema.safeParse(req.params);
    if (!params.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Destino inválido.');
    return AdminDestinationController.save(req, res, params.data.slug, null);
  }

  private static async save(
    req: AuthenticatedRequest,
    res: Response,
    slug: string,
    imageUrl: string | null
  ): Promise<Response> {
    try {
      await setDestinationPhotoUseCase(req.user?.uid ?? '', slug, imageUrl);
      return res.status(204).end();
    } catch (error) {
      if (error instanceof GuideDomainError && STATUS_BY_CODE[error.code]) {
        return sendError(res, STATUS_BY_CODE[error.code] ?? 400, error.code, error.message);
      }
      console.error('[AdminDestinationController.save]', {
        name: error instanceof Error ? error.name : 'UnknownError',
      });
      return sendError(
        res,
        503,
        'DESTINATION_PHOTO_UNAVAILABLE',
        'Não foi possível salvar a foto agora.'
      );
    }
  }
}
