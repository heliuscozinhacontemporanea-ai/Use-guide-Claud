import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';

const m = vi.hoisted(() => ({ set: vi.fn() }));
vi.mock('../../../domain/guide', async () => {
  const errors = await import('../../../domain/guide/errors/guideDomainError');
  return { GuideDomainError: errors.GuideDomainError, setDestinationPhotoUseCase: m.set };
});

import { GuideDomainError } from '../../../domain/guide/errors/guideDomainError';
import { AdminDestinationController } from './adminDestinationController';

function response() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
    end() {
      return res;
    },
  };
  return res;
}

const request = (slug: string, body: unknown = {}) =>
  ({
    params: { slug },
    body,
    user: { uid: 'admin-1', admin: true },
  }) as unknown as AuthenticatedRequest;

const URL_OK = 'https://firebasestorage.googleapis.com/v0/b/app/o/destinos%2Fprea.webp?alt=media';

describe('AdminDestinationController (D37 item 16)', () => {
  beforeEach(() => m.set.mockReset());

  it('troca a foto: 204 e grava com quem trocou', async () => {
    const res = response();
    await AdminDestinationController.setPhoto(
      request('prea', { imageUrl: URL_OK }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(204);
    expect(m.set).toHaveBeenCalledWith('admin-1', 'prea', URL_OK);
  });

  it('volta para a foto padrão com DELETE', async () => {
    const res = response();
    await AdminDestinationController.resetPhoto(request('prea'), res as unknown as Response);
    expect(res.statusCode).toBe(204);
    expect(m.set).toHaveBeenCalledWith('admin-1', 'prea', null);
  });

  it('campo extra ou slug estranho: 400 VALIDATION_ERROR, sem gravar', async () => {
    for (const req of [
      request('prea', { imageUrl: URL_OK, updatedBy: 'outro' }),
      request('../x', { imageUrl: URL_OK }),
    ]) {
      const res = response();
      await AdminDestinationController.setPhoto(req, res as unknown as Response);
      expect(res.statusCode).toBe(400);
      expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    }
    expect(m.set).not.toHaveBeenCalled();
  });

  it('destino fora da curadoria: 404 com o código do domínio', async () => {
    m.set.mockRejectedValueOnce(new GuideDomainError('NOT_FOUND', 'Destino não encontrado.'));
    const res = response();
    await AdminDestinationController.setPhoto(
      request('outro', { imageUrl: URL_OK }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('falha inesperada: 503 sem detalhe interno', async () => {
    m.set.mockRejectedValueOnce(new Error('firestore caiu: senha=xyz'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = response();
    await AdminDestinationController.setPhoto(
      request('prea', { imageUrl: URL_OK }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain('senha');
    error.mockRestore();
  });
});
