import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { runWithLogContext } from '../logging/structuredLog';
import { sendError } from './sendError';

function fakeResponse() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('sendError', () => {
  it('devolve o requestId da requisição junto do código e da mensagem', () => {
    const res = fakeResponse();
    runWithLogContext({ requestId: 'req-42' }, () =>
      sendError(res as unknown as Response, 409, 'SLOT_FULL', 'Horário lotado.')
    );
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'SLOT_FULL', message: 'Horário lotado.', requestId: 'req-42' },
    });
  });

  it('fora de uma requisição, sai sem requestId', () => {
    const res = fakeResponse();
    sendError(res as unknown as Response, 500, 'INTERNAL_ERROR', 'Erro interno.');
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL_ERROR', message: 'Erro interno.' },
    });
  });
});
