import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expireBookingApplicationUseCase } from '../../../application/usecases/bookings/expireBookingApplicationUseCase';
import { releaseBookingByBuyerApplicationUseCase } from '../../../application/usecases/bookings/releaseBookingByBuyerApplicationUseCase';
import { resumeBookingPaymentApplicationUseCase } from '../../../application/usecases/bookings/resumeBookingPaymentApplicationUseCase';
import { getBookingPaymentStatusApplicationUseCase } from '../../../application/usecases/purchases/getBookingPaymentStatusApplicationUseCase';
import { BookingDomainError } from '../../../domain/bookings';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { BookingPaymentController } from './bookingPaymentController';

vi.mock('../../../application/usecases/bookings/expireBookingApplicationUseCase', () => ({
  expireBookingApplicationUseCase: vi.fn(),
}));
vi.mock('../../../application/usecases/bookings/releaseBookingByBuyerApplicationUseCase', () => ({
  releaseBookingByBuyerApplicationUseCase: vi.fn(),
}));
vi.mock('../../../application/usecases/bookings/resumeBookingPaymentApplicationUseCase', () => ({
  resumeBookingPaymentApplicationUseCase: vi.fn(),
}));
vi.mock(
  '../../../application/usecases/purchases/getBookingPaymentStatusApplicationUseCase',
  () => ({ getBookingPaymentStatusApplicationUseCase: vi.fn() })
);

const ACTIONS = [
  BookingPaymentController.getStatus,
  BookingPaymentController.resume,
  BookingPaymentController.expire,
  BookingPaymentController.release,
];

function response() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
    send() {
      return res;
    },
    setHeader(name: string, value: string) {
      res.headers[name] = value;
    },
  };
  return res;
}

async function call(
  action: (typeof ACTIONS)[number],
  { uid = 'ana' as string | null, bookingId = 'bk_1' } = {}
) {
  const res = response();
  await action(
    {
      user: uid ? { uid } : undefined,
      params: { bookingId },
      body: { totalMinor: 1 },
      query: {},
    } as unknown as AuthenticatedRequest,
    res as unknown as Response
  );
  return res;
}

const ACTOR = { uid: 'ana', admin: false };

describe('BookingPaymentController (D52)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('sem login responde 401; código impossível responde 404', async () => {
    for (const action of ACTIONS) {
      expect(await call(action, { uid: null })).toMatchObject({
        statusCode: 401,
        body: { error: { code: 'UNAUTHENTICATED' } },
      });
      expect(await call(action, { bookingId: 'a/b' })).toMatchObject({
        statusCode: 404,
        body: { error: { code: 'NOT_FOUND' } },
      });
    }
  });

  it('reserva de outra pessoa responde 404 nas três ações (IDOR)', async () => {
    const denied = new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    vi.mocked(getBookingPaymentStatusApplicationUseCase).mockRejectedValue(denied);
    vi.mocked(resumeBookingPaymentApplicationUseCase).mockRejectedValue(denied);
    vi.mocked(expireBookingApplicationUseCase).mockRejectedValue(denied);
    vi.mocked(releaseBookingByBuyerApplicationUseCase).mockRejectedValue(denied);
    for (const action of ACTIONS) {
      expect((await call(action, { uid: 'bia' })).statusCode).toBe(404);
    }
  });

  it('situação do pagamento sai sem cache', async () => {
    vi.mocked(getBookingPaymentStatusApplicationUseCase).mockResolvedValue({
      id: 'bk_1',
      outcome: 'confirming',
    } as never);
    expect(await call(BookingPaymentController.getStatus)).toMatchObject({
      statusCode: 200,
      body: { data: { id: 'bk_1', outcome: 'confirming' } },
      headers: { 'Cache-Control': 'private, no-store' },
    });
    expect(getBookingPaymentStatusApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'bk_1');
  });

  it('tentar de novo ignora valor no corpo; fora do prazo responde 409 com código estável', async () => {
    vi.mocked(resumeBookingPaymentApplicationUseCase).mockResolvedValueOnce({
      bookingId: 'bk_1',
    } as never);
    expect((await call(BookingPaymentController.resume)).statusCode).toBe(200);
    expect(resumeBookingPaymentApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'bk_1');

    vi.mocked(resumeBookingPaymentApplicationUseCase).mockRejectedValueOnce(
      new BookingDomainError('PAYMENT_WINDOW_CLOSED', 'O tempo para pagar acabou.')
    );
    expect(await call(BookingPaymentController.resume)).toMatchObject({
      statusCode: 409,
      body: { error: { code: 'PAYMENT_WINDOW_CLOSED' } },
    });
  });

  it('tempo encerrado responde 204', async () => {
    expect((await call(BookingPaymentController.expire)).statusCode).toBe(204);
    expect(expireBookingApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'bk_1');
  });

  it('soltar a reserva responde 204; com o pagamento em andamento, 409', async () => {
    expect((await call(BookingPaymentController.release)).statusCode).toBe(204);
    expect(releaseBookingByBuyerApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'bk_1');
    vi.mocked(releaseBookingByBuyerApplicationUseCase).mockRejectedValueOnce(
      new BookingDomainError('PAYMENT_ALREADY_STARTED', 'Já pago.')
    );
    expect(await call(BookingPaymentController.release)).toMatchObject({
      statusCode: 409,
      body: { error: { code: 'PAYMENT_ALREADY_STARTED' } },
    });
  });
});
