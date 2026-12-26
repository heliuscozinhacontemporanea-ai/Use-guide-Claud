import type { Response } from 'express';
import { confirmTicketOrderPaymentClientReturnApplicationUseCase } from '../../../application/usecases/confirmTicketOrderPaymentClientReturnApplicationUseCase';
import { createTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/createTicketOrderApplicationUseCase';
import { createTicketOrderPaymentIntentApplicationUseCase } from '../../../application/usecases/createTicketOrderPaymentIntentApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../../../application/usecases/processTicketRefundApplicationUseCase';
import { expireTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/expireTicketOrderApplicationUseCase';
import { payTicketOrderApplicationUseCase } from '../../../application/usecases/purchases/payTicketOrderApplicationUseCase';
import { getTicketOrderPaymentStatusApplicationUseCase } from '../../../application/usecases/purchases/getTicketOrderPaymentStatusApplicationUseCase';
import { PaymentDomainError } from '../../../domain/payment';
import { ticketingHttpError } from '../../../domain/ticketing';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { sendError } from '../../../infrastructure/http/sendError';
import { respondToPayment } from '../purchases/respondToPayment';
import {
  confirmPaymentReturnSchema,
  createTicketOrderSchema,
  requestTicketRefundSchema,
} from './schemas/ticketOrderPaymentSchemas';

function getActor(req: AuthenticatedRequest) {
  return {
    uid: req.user?.uid || '',
    admin: req.user?.admin === true,
    role: req.user?.admin === true ? 'admin' : 'user',
    emailVerified: req.user?.emailVerified === true,
  };
}

function handleTicketingError(res: Response, error: unknown): Response {
  const known = ticketingHttpError(error);
  if (known) return sendError(res, known.status, known.code, known.message);
  if (error instanceof PaymentDomainError) {
    return sendError(res, error.statusCode, error.code, error.message);
  }
  console.error({ domain: 'ticketing', operation: 'ticketOrderPayment' }, 'falhou', {
    name: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno no serviço de ingressos.');
}

/** Compra de ingresso, do pedido ao reembolso: junta ticketing, payment e notifications. */
export class TicketOrderPaymentController {
  static async createOrder(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const parsed = createTicketOrderSchema.safeParse(req.body);
      if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
      const result = await createTicketOrderApplicationUseCase(getActor(req), parsed.data);
      return res.status(result.isIdempotentReplay ? 200 : 201).json({
        status: 'success',
        id: result.order.id,
        serverNow: result.serverNow,
        data: result,
      });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async createOrderPaymentIntent(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const result = await createTicketOrderPaymentIntentApplicationUseCase(getActor(req), {
        orderId: String(req.params.id || ''),
      });
      return res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async pay(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      return await respondToPayment(res, req.body, (input, appUrl) =>
        payTicketOrderApplicationUseCase(getActor(req), String(req.params.id || ''), input, appUrl)
      );
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async confirmOrderPaymentReturn(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const orderId = String(req.params.id || '');
      const parsed = confirmPaymentReturnSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'paymentIntentId é obrigatório.');
      }
      const result = await confirmTicketOrderPaymentClientReturnApplicationUseCase(getActor(req), {
        orderId,
        paymentIntentId: parsed.data.paymentIntentId,
      });
      return res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async getPaymentStatus(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const status = await getTicketOrderPaymentStatusApplicationUseCase(
        getActor(req),
        String(req.params.id || '')
      );
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json({ data: status });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async expireOrder(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const orderId = String(req.params.id || '');
      await expireTicketOrderApplicationUseCase(getActor(req), orderId);
      return res.status(200).json({ status: 'success', orderId, expired: true });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async requestRefund(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const parsed = requestTicketRefundSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
      }
      const orderId = String(req.params.id || '');
      const result = await processTicketRefundApplicationUseCase(getActor(req), {
        orderId,
        ...parsed.data,
      });
      return res.status(result.isReplay ? 200 : 201).json({
        status: 'success',
        data: result.refund,
      });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }
}
