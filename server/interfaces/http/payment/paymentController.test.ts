import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reconcileStripeWebhookEventApplicationUseCase } from '../../../application/usecases/reconcileStripeWebhookEventApplicationUseCase';
import { startPlanPixPaymentApplicationUseCase } from '../../../application/usecases/startPlanPixPaymentApplicationUseCase';
import { PaymentDomainError } from '../../../domain/payment/errors/paymentDomainError';
import { claimStripeWebhookEventUseCase } from '../../../domain/payment/usecases/claimStripeWebhookEventUseCase';
import { completeStripeWebhookEventUseCase } from '../../../domain/payment/usecases/completeStripeWebhookEventUseCase';
import { constructStripeWebhookEventUseCase } from '../../../domain/payment/usecases/constructStripeWebhookEventUseCase';
import { releaseStripeWebhookEventUseCase } from '../../../domain/payment/usecases/releaseStripeWebhookEventUseCase';
import { retrievePaymentIntentUseCase } from '../../../domain/payment/usecases/retrievePaymentIntentUseCase';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { PaymentController } from './paymentController';

vi.mock('../../../application/usecases/startPlanPixPaymentApplicationUseCase', () => ({
  startPlanPixPaymentApplicationUseCase: vi.fn(),
}));

vi.mock('../../../application/usecases/reconcileStripeWebhookEventApplicationUseCase', () => ({
  reconcileStripeWebhookEventApplicationUseCase: vi.fn(),
}));

vi.mock('../../../domain/payment/usecases/constructStripeWebhookEventUseCase', () => ({
  constructStripeWebhookEventUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment/usecases/claimStripeWebhookEventUseCase', () => ({
  claimStripeWebhookEventUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment/usecases/completeStripeWebhookEventUseCase', () => ({
  completeStripeWebhookEventUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment/usecases/releaseStripeWebhookEventUseCase', () => ({
  releaseStripeWebhookEventUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment/usecases/retrievePaymentIntentUseCase', () => ({
  retrievePaymentIntentUseCase: vi.fn(),
}));

describe('PaymentController', () => {
  let res: Response & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as unknown as typeof res;
  });

  const partner = {
    uid: 'user-123',
    email: 'user@example.com',
    admin: false,
    emailVerified: true,
    authTime: 1700000000,
  };
  const PLAN = { itemId: 'item-1', planId: 'monthly', idempotencyKey: 'unique-key-12345' };
  const createPlan = (body: unknown, user: typeof partner | undefined = partner) =>
    PaymentController.createPlanPaymentIntent({ user, body } as AuthenticatedRequest, res);

  it('plano: sem login, 401 no formato padrão', async () => {
    await PaymentController.createPlanPaymentIntent({ body: PLAN } as AuthenticatedRequest, res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'UNAUTHENTICATED', message: 'Não autenticado.' },
    });
  });

  it('plano: preço mandado pelo cliente é recusado', async () => {
    await createPlan({ ...PLAN, amountMinor: 1 });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(startPlanPixPaymentApplicationUseCase).not.toHaveBeenCalled();
  });

  it('plano: cria a cobrança com o preço do servidor', async () => {
    vi.mocked(startPlanPixPaymentApplicationUseCase).mockResolvedValueOnce({
      paymentIntentId: 'pi_123',
      clientSecret: 'pi_123_secret_abc',
    });
    await createPlan(PLAN);
    expect(startPlanPixPaymentApplicationUseCase).toHaveBeenCalledWith({ uid: 'user-123' }, PLAN);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      paymentIntentId: 'pi_123',
      clientSecret: 'pi_123_secret_abc',
    });
  });

  it('plano: recusa do domínio mantém o código; falha do Stripe vira 503 sem detalhe interno', async () => {
    vi.mocked(startPlanPixPaymentApplicationUseCase)
      .mockRejectedValueOnce(new PaymentDomainError('PLAN_INACTIVE', 'Plano indisponível.', 422))
      .mockRejectedValueOnce(new Error('Invalid API Key provided'));
    await createPlan(PLAN);
    expect(res.status).toHaveBeenLastCalledWith(422);
    await createPlan(PLAN);
    expect(res.status).toHaveBeenLastCalledWith(503);
    expect(res.json).toHaveBeenLastCalledWith({
      error: {
        code: 'BILLING_UNAVAILABLE',
        message: 'Não foi possível iniciar o pagamento no momento.',
      },
    });
  });

  describe('stripeWebhook', () => {
    const sampleEvent = {
      id: 'evt_123',
      type: 'payment_intent.succeeded',
      created: 1700000000,
      dataObject: { id: 'pi_123' },
    };

    it('retorna 400 quando a assinatura está ausente', async () => {
      const webhookReq = {
        headers: {},
        body: Buffer.from('{}'),
      } as unknown as Request;

      await PaymentController.stripeWebhook(webhookReq, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('sem o segredo configurado, 503: o Stripe reenvia depois', async () => {
      vi.mocked(constructStripeWebhookEventUseCase).mockImplementationOnce(() => {
        throw new PaymentDomainError('WEBHOOK_NOT_CONFIGURED', 'STRIPE_WEBHOOK_SECRET', 503);
      });
      await PaymentController.stripeWebhook(
        { headers: { 'stripe-signature': 'sig' }, body: Buffer.from('{}') } as unknown as Request,
        res
      );
      expect(res.status).toHaveBeenCalledWith(503);
      expect(JSON.stringify(vi.mocked(res.json).mock.calls)).not.toContain('STRIPE_WEBHOOK_SECRET');
    });

    it('retorna 200 com duplicate: true quando claim for already_processed e não chama reconcile', async () => {
      const webhookReq = {
        headers: { 'stripe-signature': 'sig_valid' },
        body: Buffer.from('{}'),
      } as unknown as Request;

      vi.mocked(constructStripeWebhookEventUseCase).mockReturnValueOnce(sampleEvent);
      vi.mocked(claimStripeWebhookEventUseCase).mockResolvedValueOnce('already_processed');

      await PaymentController.stripeWebhook(webhookReq, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ received: true, duplicate: true });
      expect(reconcileStripeWebhookEventApplicationUseCase).not.toHaveBeenCalled();
    });

    it('retorna 200 e chama completeStripeWebhookEventUseCase quando claim for claimed e reconcile suceder', async () => {
      const webhookReq = {
        headers: { 'stripe-signature': 'sig_valid' },
        body: Buffer.from('{}'),
      } as unknown as Request;

      vi.mocked(constructStripeWebhookEventUseCase).mockReturnValueOnce(sampleEvent);
      vi.mocked(claimStripeWebhookEventUseCase).mockResolvedValueOnce('claimed');
      vi.mocked(reconcileStripeWebhookEventApplicationUseCase).mockResolvedValueOnce({
        processed: true,
        eventType: sampleEvent.type,
      });
      vi.mocked(completeStripeWebhookEventUseCase).mockResolvedValueOnce();

      await PaymentController.stripeWebhook(webhookReq, res);

      expect(reconcileStripeWebhookEventApplicationUseCase).toHaveBeenCalledWith(sampleEvent);
      expect(claimStripeWebhookEventUseCase).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'evt_123', source: 'delivery' })
      );
      expect(completeStripeWebhookEventUseCase).toHaveBeenCalledWith('evt_123', {
        recoveredPurchase: false,
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ received: true });
    });

    it('retorna 500, chama releaseStripeWebhookEventUseCase e não chama complete quando reconcile falha', async () => {
      const webhookReq = {
        headers: { 'stripe-signature': 'sig_valid' },
        body: Buffer.from('{}'),
      } as unknown as Request;

      vi.mocked(constructStripeWebhookEventUseCase).mockReturnValueOnce(sampleEvent);
      vi.mocked(claimStripeWebhookEventUseCase).mockResolvedValueOnce('claimed');
      vi.mocked(reconcileStripeWebhookEventApplicationUseCase).mockRejectedValueOnce(
        new Error('Falha no banco')
      );
      vi.mocked(releaseStripeWebhookEventUseCase).mockResolvedValueOnce();

      await PaymentController.stripeWebhook(webhookReq, res);

      expect(releaseStripeWebhookEventUseCase).toHaveBeenCalledWith('evt_123', 'Falha no banco');
      expect(completeStripeWebhookEventUseCase).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('retorna 409 quando claim for in_progress', async () => {
      const webhookReq = {
        headers: { 'stripe-signature': 'sig_valid' },
        body: Buffer.from('{}'),
      } as unknown as Request;

      vi.mocked(constructStripeWebhookEventUseCase).mockReturnValueOnce(sampleEvent);
      vi.mocked(claimStripeWebhookEventUseCase).mockResolvedValueOnce('in_progress');

      await PaymentController.stripeWebhook(webhookReq, res);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({ received: false, inProgress: true });
      expect(reconcileStripeWebhookEventApplicationUseCase).not.toHaveBeenCalled();
    });
  });

  describe('confirmPlanPayment', () => {
    const user = {
      uid: 'partner-1',
      email: 'p@example.com',
      admin: false,
      emailVerified: true,
      authTime: 1700000000,
    };

    it('responde 404 para PaymentIntent de outro parceiro', async () => {
      vi.mocked(retrievePaymentIntentUseCase).mockResolvedValueOnce({
        id: 'pi_abc',
        status: 'succeeded',
        amountMinor: 9900,
        metadata: { partnerId: 'outro', referenceType: 'plan_payment' },
      } as never);
      await PaymentController.confirmPlanPayment(
        { user, body: { paymentIntentId: 'pi_abc' } } as AuthenticatedRequest,
        res
      );
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('informa succeeded sem ativar o plano (o webhook ativa)', async () => {
      vi.mocked(retrievePaymentIntentUseCase).mockResolvedValueOnce({
        id: 'pi_abc',
        status: 'succeeded',
        amountMinor: 9900,
        metadata: { partnerId: 'partner-1', referenceType: 'plan_payment' },
      } as never);
      await PaymentController.confirmPlanPayment(
        { user, body: { paymentIntentId: 'pi_abc' } } as AuthenticatedRequest,
        res
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: 'succeeded' });
    });

    it('rejeita paymentIntentId inválido com 400', async () => {
      await PaymentController.confirmPlanPayment(
        { user, body: { paymentIntentId: 'abc' } } as AuthenticatedRequest,
        res
      );
      expect(res.status).toHaveBeenCalledWith(400);
      expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
    });
  });
});
