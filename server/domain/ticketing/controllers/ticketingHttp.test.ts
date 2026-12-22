import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { runWithLogContext } from '../../../infrastructure/logging/structuredLog';
import { TicketingDomainError } from '../errors/ticketingDomainError';
import { handleTicketingError } from './ticketingHttp';

function fakeResponse() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('handleTicketingError', () => {
  it('erro conhecido sai com status, código e o requestId da requisição', () => {
    const res = fakeResponse();
    runWithLogContext({ requestId: 'req-3' }, () =>
      handleTicketingError(
        res as unknown as Response,
        new TicketingDomainError('CHECK_IN_CODE_LOCKED', 'Muitas tentativas.')
      )
    );
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      error: expect.objectContaining({ code: 'CHECK_IN_CODE_LOCKED', requestId: 'req-3' }),
    });
  });

  it('erro inesperado vira 500 sem detalhe interno, com o requestId', () => {
    const res = fakeResponse();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    runWithLogContext({ requestId: 'req-4' }, () =>
      handleTicketingError(res as unknown as Response, new TypeError('x is undefined'))
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno no serviço de ingressos.',
        requestId: 'req-4',
      },
    });
    expect(log).toHaveBeenCalledWith(
      { domain: 'ticketing', operation: 'handleTicketingError' },
      'falhou',
      { name: 'TypeError' }
    );
    log.mockRestore();
  });
});
