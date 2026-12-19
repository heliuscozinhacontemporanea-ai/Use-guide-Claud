import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { BookingDomainError } from '../../../domain/bookings';
import { runWithLogContext } from '../../../infrastructure/logging/structuredLog';
import { handleBookingError } from './bookingHttpErrors';

function fakeResponse() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('handleBookingError', () => {
  it('erro tipado sai com status, código e o requestId da requisição', () => {
    const res = fakeResponse();
    runWithLogContext({ requestId: 'req-7' }, () =>
      handleBookingError(
        res as unknown as Response,
        'create',
        new BookingDomainError('SLOT_UNAVAILABLE', 'Horário indisponível.')
      )
    );
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'SLOT_UNAVAILABLE', message: 'Horário indisponível.', requestId: 'req-7' },
    });
  });

  it('erro inesperado vira 500 sem detalhe interno, com o requestId', () => {
    const res = fakeResponse();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    runWithLogContext({ requestId: 'req-8' }, () =>
      handleBookingError(res as unknown as Response, 'create', new Error('firestore: deadline'))
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Não foi possível concluir a operação.',
        requestId: 'req-8',
      },
    });
    expect(log).toHaveBeenCalledWith({ domain: 'bookings', operation: 'create' }, 'falhou', {
      message: 'firestore: deadline',
    });
    log.mockRestore();
  });
});
