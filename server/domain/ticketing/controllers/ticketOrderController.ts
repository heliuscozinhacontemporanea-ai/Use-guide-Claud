import { Response } from 'express';
import { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import {
  createTicketOrderSchema,
  joinWaitlistSchema,
  quoteTicketOrderSchema,
} from '../schemas/ticketingSchema';
import { createTicketOrderUseCase } from '../usecases/createTicketOrderUseCase';
import { getTicketOrderUseCase } from '../usecases/getTicketOrderUseCase';
import { joinEventWaitlistUseCase } from '../usecases/joinEventWaitlistUseCase';
import { listUserTicketOrdersUseCase } from '../usecases/listUserTicketOrdersUseCase';
import { quoteTicketOrderUseCase } from '../usecases/quoteTicketOrderUseCase';
import { toPartnerOrderView } from '../utils/partnerOrderView';
import { getActor, handleTicketingError, sendError } from './ticketingHttp';

/** Pedidos de quem compra: criar, ver e entrar na lista de espera. */
export class TicketOrderController {
  static async createOrder(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const parsed = createTicketOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
      }
      const result = await createTicketOrderUseCase(getActor(req), parsed.data);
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

  /** Cupom conferido na hora: preço da escolha, sem criar pedido (D56). */
  static async quoteOrder(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const parsed = quoteTicketOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
      }
      const quote = await quoteTicketOrderUseCase(getActor(req), parsed.data);
      return res.status(200).json(quote);
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async listUserOrders(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const orders = await listUserTicketOrdersUseCase(getActor(req));
      return res.status(200).json({ status: 'success', data: orders });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async getOrder(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const id = String(req.params.id || '');
      const actor = getActor(req);
      const result = await getTicketOrderUseCase(actor, id);
      const isOrganizer = result.order.buyerId !== actor.uid && !actor.admin;
      return res.status(200).json({
        status: 'success',
        serverNow: result.serverNow,
        // Quem organiza vê a venda, sem nome nem e-mail de quem comprou ou vai usar (D27, §7.9 regra 4).
        data: isOrganizer ? { order: toPartnerOrderView(result.order) } : result,
      });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }

  static async joinWaitlist(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
      const parsed = joinWaitlistSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
      }
      const entry = await joinEventWaitlistUseCase(getActor(req), parsed.data);
      return res.status(201).json({ status: 'success', data: entry });
    } catch (error) {
      return handleTicketingError(res, error);
    }
  }
}
