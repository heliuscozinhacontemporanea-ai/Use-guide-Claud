import type { Response } from 'express';
import type { AuthenticatedUserContext } from '../../../shared/kernel/authenticatedUserContext';
import { cancelEventOccurrenceAndRefundApplicationUseCase } from '../../../application/usecases/cancelEventOccurrenceAndRefundApplicationUseCase';
import { createPartnerEventApplicationUseCase } from '../../../application/usecases/createPartnerEventApplicationUseCase';
import { createPartnerItemApplicationUseCase } from '../../../application/usecases/createPartnerItemApplicationUseCase';
import { deleteEventOccurrenceSafelyApplicationUseCase } from '../../../application/usecases/deleteEventOccurrenceSafelyApplicationUseCase';
import { deletePartnerEventApplicationUseCase } from '../../../application/usecases/deletePartnerEventApplicationUseCase';
import { deletePartnerItemApplicationUseCase } from '../../../application/usecases/deletePartnerItemApplicationUseCase';
import { postponeEventOccurrenceAndNotifyApplicationUseCase } from '../../../application/usecases/postponeEventOccurrenceAndNotifyApplicationUseCase';
import { updateEventOccurrenceSafelyApplicationUseCase } from '../../../application/usecases/updateEventOccurrenceSafelyApplicationUseCase';
import { updatePartnerEventApplicationUseCase } from '../../../application/usecases/updatePartnerEventApplicationUseCase';
import { updatePartnerItemApplicationUseCase } from '../../../application/usecases/updatePartnerItemApplicationUseCase';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authMiddleware';
import { createEventOccurrenceUseCase, EventDomainError } from '../../../domain/events';
import { getOwnGuideItemContactUseCase } from '../../../domain/guide';
import {
  getEventSalesAnalyticsUseCase,
  listEventCheckInsForPartnerOrAdminUseCase,
  listEventOrdersForPartnerOrAdminUseCase,
  listEventRefundsForPartnerOrAdminUseCase,
  toPartnerOrderView,
} from '../../../domain/ticketing';
import {
  createPartnerEventOccurrenceSchema,
  createPartnerEventSchema,
  createPartnerItemSchema,
  updatePartnerEventOccurrenceSchema,
  updatePartnerEventSchema,
  updatePartnerItemSchema,
} from './schemas/partnerContentSchema';

function requireGuideContext(req: AuthenticatedRequest): AuthenticatedUserContext {
  if (!req.guideUserContext) {
    throw new Error('Contexto de autorização não resolvido');
  }
  return req.guideUserContext;
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function getErrorReason(error: unknown): string | undefined {
  if (!(error instanceof EventDomainError)) return undefined;
  const reason = (error as { reason?: unknown }).reason;
  return typeof reason === 'string' ? reason : undefined;
}

function sendControllerError(res: Response, error: unknown, fallbackMessage: string): Response {
  const code = getErrorCode(error);
  if (code === 'FORBIDDEN') {
    return res.status(403).json({
      error: error instanceof Error ? error.message : 'Acesso proibido',
    });
  }
  if (code === 'NOT_FOUND') {
    return res.status(404).json({
      error: error instanceof Error ? error.message : 'Recurso não encontrado',
    });
  }
  if (code === 'CONTACT_IN_TEXT') {
    // Campo e trechos achados, para o formulário marcar o campo (C2/B37).
    const details = (error as { details?: { field: string; found: string[] } }).details;
    return res.status(422).json({
      error: {
        code,
        message: error instanceof Error ? error.message : 'Contato no texto',
        ...details,
      },
    });
  }
  if (code === 'LISTING_INCOMPLETE') {
    // Anúncio publicado não pode perder um passo completo (D34): a tela mostra o que falta.
    const details = (error as { details?: { steps: Array<{ id: string; missing: string[] }> } })
      .details;
    return res.status(422).json({
      error: {
        code,
        message: error instanceof Error ? error.message : 'Anúncio incompleto',
        ...details,
      },
    });
  }
  // Travas com código próprio (D27, D34): a tela traduz pelo código (AGENTS.md §10.2, §12.5).
  const reason = getErrorReason(error);
  if (reason) {
    const status = code === 'CONFLICT' ? 409 : 422;
    return res.status(status).json({ error: { code: reason, message: (error as Error).message } });
  }
  if (code === 'ABSORB_PRICE_TOO_LOW') {
    return res.status(422).json({
      error: { code, message: error instanceof Error ? error.message : 'Preço abaixo do mínimo' },
    });
  }
  if (code === 'LISTING_NAME_RESERVED') {
    return res.status(422).json({
      error: { code, message: error instanceof Error ? error.message : 'Nome reservado' },
    });
  }
  if (code === 'LISTING_HAS_BOOKINGS' || code === 'LISTING_HAS_EVENTS') {
    return res.status(409).json({
      error: { code, message: error instanceof Error ? error.message : 'Anúncio em uso' },
    });
  }
  if (code === 'UNPROCESSABLE_ENTITY') {
    return res.status(422).json({
      error: error instanceof Error ? error.message : 'Operação não permitida',
    });
  }
  if (code === 'INVALID_ARGUMENT' || code === 'VALIDATION_ERROR' || code === 'INVALID_ID') {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Dados inválidos',
    });
  }
  // Sem a mensagem do erro: ela pode trazer o que o parceiro escreveu (AGENTS.md §10.3).
  console.error({ domain: 'partners', operation: 'partnerContent' }, 'falhou', {
    reason: error instanceof Error ? error.name : 'desconhecido',
  });
  return res.status(500).json({
    error: fallbackMessage,
  });
}

export class PartnerContentController {
  static async createItem(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const parsed = createPartnerItemSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }
      const itemId = await createPartnerItemApplicationUseCase(user, parsed.data);
      return res.status(201).json({ status: 'success', id: itemId });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao criar item do parceiro');
    }
  }

  static async updateItem(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });

      const parsed = updatePartnerItemSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }
      await updatePartnerItemApplicationUseCase(user, id, parsed.data);
      return res.status(200).json({ status: 'success', message: 'Item atualizado com sucesso' });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao atualizar item do parceiro');
    }
  }

  static async getItemContact(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });
      const contact = await getOwnGuideItemContactUseCase(user, id);
      return res.status(200).json({ phone: contact.phone ?? null });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao ler o contato do item');
    }
  }

  static async deleteItem(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });

      await deletePartnerItemApplicationUseCase(user, id);
      return res.status(200).json({ status: 'success', message: 'Item excluído com sucesso' });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao excluir item do parceiro');
    }
  }

  static async createEvent(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const parsed = createPartnerEventSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }
      const eventId = await createPartnerEventApplicationUseCase(user, parsed.data);
      return res.status(201).json({ status: 'success', id: eventId });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao criar evento do parceiro');
    }
  }

  static async updateEvent(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });

      const parsed = updatePartnerEventSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }
      await updatePartnerEventApplicationUseCase(user, id, parsed.data);
      return res.status(200).json({ status: 'success', message: 'Evento atualizado com sucesso' });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao atualizar evento do parceiro');
    }
  }

  static async deleteEvent(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });

      await deletePartnerEventApplicationUseCase(user, id);
      return res.status(200).json({ status: 'success', message: 'Evento excluído com sucesso' });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao excluir evento do parceiro');
    }
  }

  static async createEventOccurrence(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawId = req.params.id;
      const eventListingId = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!eventListingId) return res.status(400).json({ error: 'ID do evento é obrigatório' });

      const parsed = createPartnerEventOccurrenceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }

      const occurrence = await createEventOccurrenceUseCase(user, {
        ...parsed.data,
        eventListingId,
      });
      return res.status(201).json({ status: 'success', id: occurrence.id, data: occurrence });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao criar ocorrência do evento');
    }
  }

  static async updateEventOccurrence(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawOccId = req.params.occurrenceId;
      const occurrenceId = Array.isArray(rawOccId) ? rawOccId[0] : rawOccId;
      if (!occurrenceId) return res.status(400).json({ error: 'ID da ocorrência é obrigatório' });

      const parsed = updatePartnerEventOccurrenceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: parsed.error.format(),
        });
      }

      const updated = await updateEventOccurrenceSafelyApplicationUseCase(
        user,
        occurrenceId,
        parsed.data
      );
      return res.status(200).json({ status: 'success', data: updated });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao atualizar ocorrência do evento');
    }
  }

  static async cancelEventOccurrence(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawOccId = req.params.occurrenceId;
      const occurrenceId = Array.isArray(rawOccId) ? rawOccId[0] : rawOccId;
      if (!occurrenceId) return res.status(400).json({ error: 'ID da ocorrência é obrigatório' });

      const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
      const updated = await cancelEventOccurrenceAndRefundApplicationUseCase(
        user,
        occurrenceId,
        reason
      );
      return res.status(200).json({ status: 'success', data: updated });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao cancelar ocorrência do evento');
    }
  }

  static async postponeEventOccurrence(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawOccId = req.params.occurrenceId;
      const occurrenceId = Array.isArray(rawOccId) ? rawOccId[0] : rawOccId;
      if (!occurrenceId) return res.status(400).json({ error: 'ID da ocorrência é obrigatório' });

      const startsAt = String(req.body?.startsAt ?? '');
      const endsAt = String(req.body?.endsAt ?? '');
      const reason = String(req.body?.reason ?? 'Evento adiado pelo parceiro.');
      const result = await postponeEventOccurrenceAndNotifyApplicationUseCase(user, occurrenceId, {
        startsAt,
        endsAt,
        salesStartsAt: req.body?.salesStartsAt,
        salesEndsAt: req.body?.salesEndsAt,
        reason,
      });
      return res.status(200).json({ status: 'success', data: result });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao adiar ocorrência do evento');
    }
  }

  static async deleteEventOccurrence(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const rawOccId = req.params.occurrenceId;
      const occurrenceId = Array.isArray(rawOccId) ? rawOccId[0] : rawOccId;
      if (!occurrenceId) return res.status(400).json({ error: 'ID da ocorrência é obrigatório' });

      const result = await deleteEventOccurrenceSafelyApplicationUseCase(user, occurrenceId);
      return res.status(200).json({ status: 'success', ...result });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao remover ocorrência do evento');
    }
  }

  static async listEventOrders(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const id = String(req.params.id || '');
      const orders = await listEventOrdersForPartnerOrAdminUseCase(user, id);
      // Parceiro não recebe nome, e-mail nem documento do comprador (§7.9, decisão 1e.2); o admin, sim.
      const data = user.admin ? orders : orders.map(toPartnerOrderView);
      return res.status(200).json({ status: 'success', data });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao consultar pedidos do evento');
    }
  }

  static async listEventCheckIns(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const id = String(req.params.id || '');
      const checkIns = await listEventCheckInsForPartnerOrAdminUseCase(user, id);
      return res.status(200).json({ status: 'success', data: checkIns });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao consultar check-ins do evento');
    }
  }

  static async listEventRefunds(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const id = String(req.params.id || '');
      const refunds = await listEventRefundsForPartnerOrAdminUseCase(user, id);
      return res.status(200).json({ status: 'success', data: refunds });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao consultar reembolsos do evento');
    }
  }

  static async getEventSalesAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const user = requireGuideContext(req);
      const id = String(req.params.id || '');
      const occurrenceId =
        typeof req.query.occurrenceId === 'string' ? req.query.occurrenceId : undefined;
      const analytics = await getEventSalesAnalyticsUseCase(user, id, occurrenceId);
      return res.status(200).json({ status: 'success', data: analytics });
    } catch (error: unknown) {
      return sendControllerError(res, error, 'Erro ao consultar métricas de vendas do evento');
    }
  }
}
