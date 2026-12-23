import type { Request, Response } from 'express';
import { reconcileStripeWebhookEventApplicationUseCase } from '../../../application/usecases/reconcileStripeWebhookEventApplicationUseCase';
import { startPlanPixPaymentApplicationUseCase } from '../../../application/usecases/startPlanPixPaymentApplicationUseCase';
import {
  claimStripeWebhookEventUseCase,
  completeStripeWebhookEventUseCase,
  constructStripeWebhookEventUseCase,
  PaymentDomainError,
  releaseStripeWebhookEventUseCase,
  retrievePaymentIntentUseCase,
} from '../../../domain/payment';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { sendError } from '../../../infrastructure/http/sendError';
import {
  ConfirmPlanPaymentSchema,
  CreatePlanPaymentIntentSchema,
} from './schemas/planPaymentSchemas';

function logFailure(operation: string, error: unknown, details: Record<string, unknown> = {}) {
  console.error({ domain: 'payment', operation }, 'falhou', {
    ...details,
    message: error instanceof Error ? error.message : 'Erro desconhecido',
  });
}

export class PaymentController {
  static async createPlanPaymentIntent(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> {
    if (!req.user?.uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const parsed = CreatePlanPaymentIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Dados de pagamento inválidos.');
    }
    try {
      const payment = await startPlanPixPaymentApplicationUseCase(
        { uid: req.user.uid },
        parsed.data
      );
      return res.status(201).json(payment);
    } catch (error: unknown) {
      if (error instanceof PaymentDomainError) {
        return sendError(res, error.statusCode, error.code, error.message);
      }
      logFailure('createPlanPaymentIntent', error);
      return sendError(
        res,
        503,
        'BILLING_UNAVAILABLE',
        'Não foi possível iniciar o pagamento no momento.'
      );
    }
  }

  static async confirmPlanPayment(req: AuthenticatedRequest, res: Response): Promise<Response> {
    if (!req.user?.uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const parsed = ConfirmPlanPaymentSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
    try {
      const intent = await retrievePaymentIntentUseCase(parsed.data.paymentIntentId);
      if (
        intent.metadata?.partnerId !== req.user.uid ||
        intent.metadata?.referenceType !== 'plan_payment'
      ) {
        return sendError(res, 404, 'NOT_FOUND', 'Pagamento não encontrado.');
      }
      // Só informa o status: quem ativa o plano é o webhook (AGENTS.md §8.4).
      const status =
        intent.status === 'succeeded'
          ? 'succeeded'
          : intent.status === 'processing'
            ? 'processing'
            : intent.status === 'canceled'
              ? 'canceled'
              : intent.status === 'requires_payment_method'
                ? 'failed'
                : 'pending';
      return res.status(200).json({ status });
    } catch (error: unknown) {
      logFailure('confirmPlanPayment', error);
      return sendError(res, 503, 'BILLING_UNAVAILABLE', 'Tente novamente.');
    }
  }

  static async stripeWebhook(req: Request, res: Response): Promise<Response> {
    const signature = req.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      return sendError(res, 400, 'WEBHOOK_SIGNATURE_MISSING', 'Assinatura ausente.');
    }

    const rawBody = req.body;
    if (!Buffer.isBuffer(rawBody) && typeof rawBody !== 'string') {
      return sendError(res, 400, 'WEBHOOK_RAW_BODY_REQUIRED', 'Corpo bruto obrigatório.');
    }

    let verifiedEvent: ReturnType<typeof constructStripeWebhookEventUseCase>;
    try {
      verifiedEvent = constructStripeWebhookEventUseCase(rawBody, signature);
    } catch (error: unknown) {
      // Sem o segredo configurado a falha é nossa, não do evento: 503 deixa o Stripe reenviar depois.
      if (error instanceof PaymentDomainError) {
        logFailure('stripeWebhook.config', error);
        return sendError(res, error.statusCode, error.code, 'Webhook indisponível.');
      }
      return sendError(res, 400, 'WEBHOOK_SIGNATURE_INVALID', 'Assinatura inválida.');
    }

    try {
      const claim = await claimStripeWebhookEventUseCase({
        eventId: verifiedEvent.id,
        eventType: verifiedEvent.type,
      });
      if (claim === 'already_processed') {
        return res.status(200).json({ received: true, duplicate: true });
      }
      if (claim === 'in_progress') {
        // Não-2xx faz o Stripe reenviar depois, quando a reserva atual tiver expirado ou concluído.
        return res.status(409).json({ received: false, inProgress: true });
      }
    } catch (error: unknown) {
      logFailure('stripeWebhook.claim', error, { eventId: verifiedEvent.id });
      return sendError(res, 500, 'WEBHOOK_CLAIM_FAILED', 'Falha temporária.');
    }

    try {
      await reconcileStripeWebhookEventApplicationUseCase(verifiedEvent);
      await completeStripeWebhookEventUseCase(verifiedEvent.id);
      console.info({ domain: 'payment', operation: 'stripeWebhook' }, 'processado', {
        eventId: verifiedEvent.id,
        type: verifiedEvent.type,
      });
      return res.status(200).json({ received: true });
    } catch (error: unknown) {
      logFailure('stripeWebhook.process', error, {
        eventId: verifiedEvent.id,
        type: verifiedEvent.type,
      });
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      await releaseStripeWebhookEventUseCase(verifiedEvent.id, message).catch(() => undefined);
      // 500 de propósito: o Stripe reenvia o evento por até 3 dias em live mode.
      return sendError(res, 500, 'WEBHOOK_PROCESSING_FAILED', 'Evento não processado.');
    }
  }
}
