import type { Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmTicketOrderPaymentClientReturnApplicationUseCase } from '../../../application/usecases/confirmTicketOrderPaymentClientReturnApplicationUseCase';
import { createTicketOrderPaymentIntentApplicationUseCase } from '../../../application/usecases/createTicketOrderPaymentIntentApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../../../application/usecases/processTicketRefundApplicationUseCase';
import { createTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/createTicketOrderApplicationUseCase';
import { expireTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/expireTicketOrderApplicationUseCase';
import { getTicketOrderPaymentStatusApplicationUseCase } from '../../../application/usecases/purchases/getTicketOrderPaymentStatusApplicationUseCase';
import { payTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/payTicketOrderApplicationUseCase';
import { OrderNotFoundError, TicketingDomainError } from '../../../domain/ticketing';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { TicketOrderPaymentController } from './ticketOrderPaymentController';

vi.mock('../../../application/usecases/createTicketOrderPaymentIntentApplicationUseCase', () => ({
  createTicketOrderPaymentIntentApplicationUseCase: vi.fn(),
}));
vi.mock(
  '../../../application/usecases/confirmTicketOrderPaymentClientReturnApplicationUseCase',
  () => ({
    confirmTicketOrderPaymentClientReturnApplicationUseCase: vi.fn(),
  })
);
vi.mock('../../../application/usecases/processTicketRefundApplicationUseCase', () => ({
  processTicketRefundApplicationUseCase: vi.fn(),
}));
vi.mock('../../../application/usecases/purchases/createTicketOrderApplicationUseCase', () => ({
  createTicketOrderApplicationUseCase: vi.fn(),
}));
vi.mock('../../../application/usecases/purchases/expireTicketOrderApplicationUseCase', () => ({
  expireTicketOrderApplicationUseCase: vi.fn(),
}));
vi.mock(
  '../../../application/usecases/purchases/getTicketOrderPaymentStatusApplicationUseCase',
  () => ({ getTicketOrderPaymentStatusApplicationUseCase: vi.fn() })
);

vi.mock('../../../application/usecases/purchases/payTicketOrderApplicationUseCase', () => ({
  payTicketOrderApplicationUseCase: vi.fn(),
}));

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
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      res.headers[name] = value;
    },
  };
  return res;
}

const buyer = (body: unknown = {}, query: Record<string, string> = {}) =>
  ({
    user: { uid: 'ana', emailVerified: true },
    params: { id: 'order-1' },
    body,
    query,
  }) as unknown as AuthenticatedRequest;

const ACTOR = { uid: 'ana', admin: false, role: 'user', emailVerified: true };

describe('TicketOrderPaymentController (pagar e reembolsar ingresso)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', 'https://useguide.com.br');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('sem login responde 401 em todas as ações', async () => {
    for (const action of [
      TicketOrderPaymentController.createOrderPaymentIntent,
      TicketOrderPaymentController.confirmOrderPaymentReturn,
      TicketOrderPaymentController.getPaymentStatus,
      TicketOrderPaymentController.pay,
      TicketOrderPaymentController.expireOrder,
      TicketOrderPaymentController.requestRefund,
    ]) {
      const res = response();
      await action(
        { params: {}, body: {}, query: {} } as unknown as AuthenticatedRequest,
        res as unknown as Response
      );
      expect(res.statusCode).toBe(401);
      expect(res.body).toEqual({ error: { code: 'UNAUTHENTICATED', message: expect.any(String) } });
    }
  });

  it('pagar: só o pedido da rota vale; preço ou chave no corpo são ignorados', async () => {
    vi.mocked(createTicketOrderPaymentIntentApplicationUseCase).mockResolvedValue({
      clientSecret: 'cs',
    } as never);
    const res = response();
    await TicketOrderPaymentController.createOrderPaymentIntent(
      buyer({ totalMinor: 1, idempotencyKey: 'minha' }),
      res as unknown as Response
    );
    expect(createTicketOrderPaymentIntentApplicationUseCase).toHaveBeenLastCalledWith(ACTOR, {
      orderId: 'order-1',
    });
    expect(res.statusCode).toBe(200);
  });

  it('confirmar o retorno exige o paymentIntentId', async () => {
    let res = response();
    await TicketOrderPaymentController.confirmOrderPaymentReturn(
      buyer({}),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(400);

    vi.mocked(confirmTicketOrderPaymentClientReturnApplicationUseCase).mockResolvedValueOnce({
      status: 'paid',
    } as never);
    res = response();
    await TicketOrderPaymentController.confirmOrderPaymentReturn(
      buyer({ paymentIntentId: 'pi_123' }),
      res as unknown as Response
    );
    expect(confirmTicketOrderPaymentClientReturnApplicationUseCase).toHaveBeenCalledWith(ACTOR, {
      orderId: 'order-1',
      paymentIntentId: 'pi_123',
    });
    expect(res.statusCode).toBe(200);
  });

  it('pagar na página (D57): forma e total conferidos vão ao caso de uso, sem cache na resposta', async () => {
    const body = {
      method: { type: 'pix' },
      acceptedTotalMinor: 16_031,
      attemptKey: 'tentativa-1',
    };
    vi.mocked(payTicketOrderApplicationUseCase).mockResolvedValue({
      outcome: 'submitted',
      paymentIntentId: 'pi_1',
      status: 'requires_action',
      clientSecret: 'cs',
      declineCode: null,
    });
    let res = response();
    await TicketOrderPaymentController.pay(buyer(body), res as unknown as Response);
    expect(payTicketOrderApplicationUseCase).toHaveBeenCalledWith(
      ACTOR,
      'order-1',
      body,
      'https://useguide.com.br'
    );
    expect(res).toMatchObject({
      statusCode: 200,
      body: { data: { outcome: 'submitted', paymentIntentId: 'pi_1' } },
      headers: { 'Cache-Control': 'private, no-store' },
    });

    res = response();
    await TicketOrderPaymentController.pay(
      buyer({ ...body, serviceFeeMinor: 0 }),
      res as unknown as Response
    );
    expect(res).toMatchObject({
      statusCode: 400,
      body: { error: { code: 'VALIDATION_ERROR' } },
    });

    vi.stubEnv('APP_URL', '');
    res = response();
    await TicketOrderPaymentController.pay(buyer(body), res as unknown as Response);
    expect(res).toMatchObject({
      statusCode: 503,
      body: { error: { code: 'SERVICE_UNAVAILABLE' } },
    });
    expect(payTicketOrderApplicationUseCase).toHaveBeenCalledTimes(1);

    vi.stubEnv('APP_URL', 'https://useguide.com.br');
    vi.mocked(payTicketOrderApplicationUseCase).mockRejectedValueOnce(new OrderNotFoundError());
    res = response();
    await TicketOrderPaymentController.pay(buyer(body), res as unknown as Response);
    expect(res.statusCode).toBe(404);
  });

  it('situação do pagamento sai sem cache; pedido de outra pessoa responde 404', async () => {
    vi.mocked(getTicketOrderPaymentStatusApplicationUseCase).mockResolvedValueOnce({
      id: 'order-1',
      outcome: 'declined',
    } as never);
    let res = response();
    await TicketOrderPaymentController.getPaymentStatus(buyer(), res as unknown as Response);
    expect(res).toMatchObject({
      statusCode: 200,
      body: { data: { outcome: 'declined' } },
      headers: { 'Cache-Control': 'private, no-store' },
    });
    expect(getTicketOrderPaymentStatusApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'order-1');

    vi.mocked(getTicketOrderPaymentStatusApplicationUseCase).mockRejectedValueOnce(
      new OrderNotFoundError()
    );
    res = response();
    await TicketOrderPaymentController.getPaymentStatus(buyer(), res as unknown as Response);
    expect(res.statusCode).toBe(404);
  });

  it('tempo encerrado: só quem comprou pede, pelo pedido da rota', async () => {
    const res = response();
    await TicketOrderPaymentController.expireOrder(
      buyer({ orderId: 'outro' }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(200);
    expect(expireTicketOrderApplicationUseCase).toHaveBeenCalledWith(ACTOR, 'order-1');
  });

  it('reembolso: 201 na primeira vez, 200 quando repete a mesma chave', async () => {
    const body = { reason: 'Não posso ir', idempotencyKey: 'ref-1' };
    vi.mocked(processTicketRefundApplicationUseCase)
      .mockResolvedValueOnce({ refund: { id: 'r1' }, isReplay: false } as never)
      .mockResolvedValueOnce({ refund: { id: 'r1' }, isReplay: true } as never);
    let res = response();
    await TicketOrderPaymentController.requestRefund(buyer(body), res as unknown as Response);
    expect(res.statusCode).toBe(201);
    res = response();
    await TicketOrderPaymentController.requestRefund(buyer(body), res as unknown as Response);
    expect(res.statusCode).toBe(200);
  });

  it('erros do domínio saem com código estável; inesperado vira 500 sem detalhe', async () => {
    vi.mocked(processTicketRefundApplicationUseCase).mockRejectedValueOnce(
      new TicketingDomainError('REFUND_NOT_IN_POLICY', 'Sem reembolso.')
    );
    let res = response();
    await TicketOrderPaymentController.requestRefund(
      buyer({ reason: 'x', idempotencyKey: 'k' }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(422);
    expect(res.body).toMatchObject({ error: { code: 'REFUND_NOT_IN_POLICY' } });

    vi.mocked(createTicketOrderPaymentIntentApplicationUseCase).mockRejectedValueOnce(
      new OrderNotFoundError()
    );
    res = response();
    await TicketOrderPaymentController.createOrderPaymentIntent(
      buyer({}),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(404);

    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(createTicketOrderPaymentIntentApplicationUseCase).mockRejectedValueOnce(
      new Error('stripe: sk_test_segredo')
    );
    res = response();
    await TicketOrderPaymentController.createOrderPaymentIntent(
      buyer({}),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('sk_test');
  });
});

describe('POST /orders', () => {
  const ORDER = {
    occurrenceId: 'occ-1',
    items: [{ ticketTypeId: 'lote-1', quantity: 1, holders: [{ name: 'Ana Souza' }] }],
    buyer: { name: 'Ana Souza' },
    idempotencyKey: 'chave-1',
    acceptedTermsVersion: '2026-12-24',
    locale: 'fr',
  };

  it('cria com o idioma da tela e devolve 201; a repetição devolve 200', async () => {
    const result = { order: { id: 'o1' }, serverNow: 'agora', isIdempotentReplay: false };
    vi.mocked(createTicketOrderApplicationUseCase).mockResolvedValueOnce(result as never);
    const created = response();
    await TicketOrderPaymentController.createOrder(buyer(ORDER), created as unknown as Response);
    expect(created.statusCode).toBe(201);
    expect(created.body).toMatchObject({ id: 'o1', serverNow: 'agora' });
    expect(createTicketOrderApplicationUseCase).toHaveBeenCalledWith(
      ACTOR,
      expect.objectContaining({ locale: 'fr' })
    );

    vi.mocked(createTicketOrderApplicationUseCase).mockResolvedValueOnce({
      ...result,
      isIdempotentReplay: true,
    } as never);
    const replay = response();
    await TicketOrderPaymentController.createOrder(buyer(ORDER), replay as unknown as Response);
    expect(replay.statusCode).toBe(200);
  });

  it('preço vindo do cliente é recusado', async () => {
    const res = response();
    await TicketOrderPaymentController.createOrder(
      buyer({ ...ORDER, totalMinor: 1 }),
      res as unknown as Response
    );
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });
});
