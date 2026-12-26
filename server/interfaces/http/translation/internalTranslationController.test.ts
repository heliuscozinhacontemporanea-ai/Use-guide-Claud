import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const run = vi.hoisted(() => vi.fn());
vi.mock(
  '../../../application/usecases/translation/translatePendingTextsApplicationUseCase',
  () => ({ translatePendingTextsApplicationUseCase: run })
);

import { InternalTranslationController } from './internalTranslationController';

async function call() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  await InternalTranslationController.run({} as Request, { status } as unknown as Response);
  return { status, json };
}

describe('InternalTranslationController', () => {
  beforeEach(() => vi.clearAllMocks());

  it('devolve quantos lotes e ofertas passaram pela fila', async () => {
    run.mockResolvedValue({ lots: 2, offers: 1 });
    const { status, json } = await call();
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ data: { lots: 2, offers: 1 } });
  });

  it('falha responde 500 sem detalhe interno', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    run.mockRejectedValue(new Error('firestore fora'));
    const { status, json } = await call();
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: { code: 'TRANSLATION_JOB_FAILED', message: 'Falha ao traduzir os textos.' },
    });
    expect(JSON.stringify(json.mock.calls)).not.toContain('firestore');
    log.mockRestore();
  });
});
