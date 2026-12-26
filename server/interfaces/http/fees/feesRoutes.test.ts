import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FEE_ENV, TEST_FEES } from '../../../test/fees';
import { getFees } from './feesRoutes';

function call() {
  const json = vi.fn();
  const setHeader = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  getFees({} as Request, { status, setHeader } as unknown as Response);
  return { status, json, setHeader };
}

describe('GET /api/fees (D57)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('devolve a tabela de taxas, com cache curto', () => {
    for (const [name, value] of Object.entries(FEE_ENV)) vi.stubEnv(name, value);
    const { status, json, setHeader } = call();
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ data: TEST_FEES });
    expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'public, max-age=300, s-maxage=300');
  });

  it('sem as taxas configuradas responde 503, sem guardar no cache', () => {
    for (const name of Object.keys(FEE_ENV)) vi.stubEnv(name, '');
    const { status, json, setHeader } = call();
    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      error: expect.objectContaining({ code: 'SERVICE_UNAVAILABLE' }),
    });
    expect(setHeader).not.toHaveBeenCalled();
  });
});
