import type { Response } from 'express';
import { answerServiceConfirmationApplicationUseCase } from '../../../application/usecases/bookings/answerServiceConfirmationApplicationUseCase';
import { cancelBookingByBuyerApplicationUseCase } from '../../../application/usecases/bookings/cancelBookingByBuyerApplicationUseCase';
import { createBookingApplicationUseCase } from '../../../application/usecases/bookings/createBookingApplicationUseCase';
import { getBookingContactApplicationUseCase } from '../../../application/usecases/bookings/getBookingContactApplicationUseCase';
import { markBookingNoShowApplicationUseCase } from '../../../application/usecases/bookings/markBookingNoShowApplicationUseCase';
import { quoteBookingApplicationUseCase } from '../../../application/usecases/bookings/quoteBookingApplicationUseCase';
import { reportProviderAbsentApplicationUseCase } from '../../../application/usecases/bookings/reportProviderAbsentApplicationUseCase';
import { respondToArrivalApplicationUseCase } from '../../../application/usecases/bookings/respondToArrivalApplicationUseCase';
import {
  getBookingCheckInCodeUseCase,
  getBookingForActorUseCase,
  getBookingServiceStartsUseCase,
  getEntryPassUseCase,
  listAvailableSlotsUseCase,
  listMyBookingsUseCase,
  setParticipantNameUseCase,
} from '../../../domain/bookings';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { handleBookingError, sendError } from './bookingHttpErrors';
import { toBookingDetails, toBuyerBooking, toSellerBooking } from './bookingResponses';
import {
  ArrivalResponseSchema,
  CancelBookingSchema,
  CreateBookingSchema,
  DocumentIdSchema,
  IdempotencyKeyHeaderSchema,
  PageQuerySchema,
  ParticipantNameSchema,
  QuoteBookingSchema,
  ServiceConfirmationAnswerSchema,
  SlotWindowQuerySchema,
} from './schemas/bookingSchemas';

function actorOf(req: AuthenticatedRequest) {
  return req.user ? { uid: req.user.uid, admin: req.user.admin === true } : null;
}

export class BookingsController {
  static async listSlots(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const offerId = DocumentIdSchema.safeParse(req.params.offerId);
    const window = SlotWindowQuerySchema.safeParse(req.query);
    if (!offerId.success || !window.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Parâmetros inválidos.');
    }
    try {
      const slots = await listAvailableSlotsUseCase(offerId.data, window.data.from, window.data.to);
      return res.status(200).json({ data: slots });
    } catch (error) {
      return handleBookingError(res, 'listSlots', error);
    }
  }

  /** Cupom conferido na hora: preço da escolha, sem reservar (D56). */
  static async quote(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const parsed = QuoteBookingSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
    try {
      const quote = await quoteBookingApplicationUseCase(actor, parsed.data);
      return res.status(200).json(quote);
    } catch (error) {
      return handleBookingError(res, 'quote', error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const parsed = CreateBookingSchema.safeParse(req.body);
    // Idempotency-Key no header (AGENTS.md §10.1) vale quando o corpo não traz a chave.
    const headerKey = IdempotencyKeyHeaderSchema.safeParse(req.headers['idempotency-key']);
    const idempotencyKey = parsed.success
      ? (parsed.data.idempotencyKey ?? (headerKey.success ? headerKey.data : undefined))
      : undefined;
    if (!parsed.success || !idempotencyKey) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Dados da reserva inválidos.');
    }
    try {
      const result = await createBookingApplicationUseCase(
        {
          uid: req.user.uid,
          admin: req.user.admin === true,
          emailVerified: req.user.emailVerified,
        },
        { ...parsed.data, idempotencyKey }
      );
      return res.status(201).json(result);
    } catch (error) {
      return handleBookingError(res, 'create', error);
    }
  }

  static async listMine(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const page = PageQuerySchema.safeParse(req.query);
    if (!page.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Parâmetros inválidos.');
    try {
      const result = await listMyBookingsUseCase(actor, page.data);
      const starts = await getBookingServiceStartsUseCase(result.data);
      return res.status(200).json({
        data: result.data.map((booking) => toBuyerBooking(booking, starts.get(booking.id) ?? null)),
        nextCursor: result.nextCursor,
      });
    } catch (error) {
      return handleBookingError(res, 'listMine', error);
    }
  }

  static async get(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const details = await getBookingForActorUseCase(actor, bookingId.data);
      const starts = await getBookingServiceStartsUseCase([details.booking]);
      return res
        .status(200)
        .json(
          toBookingDetails(details, actor.uid, actor.admin, starts.get(details.booking.id) ?? null)
        );
    } catch (error) {
      return handleBookingError(res, 'get', error);
    }
  }

  static async getCheckInCode(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const view = await getBookingCheckInCodeUseCase(actor, bookingId.data);
      // O código não pode ficar em cache de proxy nem do navegador.
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(view);
    } catch (error) {
      return handleBookingError(res, 'getCheckInCode', error);
    }
  }

  /** C2/B37: telefone do outro lado, para o WhatsApp com mensagem pronta; nunca em cache. */
  static async getContact(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const view = await getBookingContactApplicationUseCase(actor, bookingId.data);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(view);
    } catch (error) {
      return handleBookingError(res, 'getContact', error);
    }
  }

  static async getEntryPass(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const view = await getEntryPassUseCase(actor, bookingId.data);
      // QR e código não podem ficar em cache de proxy nem do navegador.
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(view);
    } catch (error) {
      return handleBookingError(res, 'getEntryPass', error);
    }
  }

  static async setParticipantName(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    const unit = Number(req.params.unit);
    const body = ParticipantNameSchema.safeParse(req.body);
    if (!bookingId.success || !Number.isInteger(unit) || unit < 0 || unit > 49 || !body.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Nome inválido.');
    }
    try {
      const participant = await setParticipantNameUseCase(
        actor,
        bookingId.data,
        unit,
        body.data.name
      );
      return res
        .status(200)
        .json({ unit, name: participant.name, changed: Boolean(participant.nameChangedAt) });
    } catch (error) {
      return handleBookingError(res, 'setParticipantName', error);
    }
  }

  static async cancel(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    const body = CancelBookingSchema.safeParse(req.body ?? {});
    if (!bookingId.success || !body.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
    }
    try {
      const result = await cancelBookingByBuyerApplicationUseCase(
        actor,
        bookingId.data,
        body.data.reason ?? ''
      );
      return res.status(200).json(result);
    } catch (error) {
      return handleBookingError(res, 'cancel', error);
    }
  }

  static async markNoShow(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const booking = await markBookingNoShowApplicationUseCase(actor, bookingId.data);
      return res.status(200).json(toSellerBooking(booking));
    } catch (error) {
      return handleBookingError(res, 'markNoShow', error);
    }
  }

  /** "Estou chegando" ou "Não vou mais" (D27, p45). */
  static async respondToArrival(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    const body = ArrivalResponseSchema.safeParse(req.body);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    if (!body.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Resposta inválida.');
    try {
      const booking = await respondToArrivalApplicationUseCase(
        actor,
        bookingId.data,
        body.data.response
      );
      return res.status(200).json(toBuyerBooking(booking));
    } catch (error) {
      return handleBookingError(res, 'respondToArrival', error);
    }
  }

  static async reportProviderAbsent(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
    try {
      const booking = await reportProviderAbsentApplicationUseCase(actor, bookingId.data);
      return res.status(200).json(toBuyerBooking(booking));
    } catch (error) {
      return handleBookingError(res, 'reportProviderAbsent', error);
    }
  }

  static async answerServiceConfirmation(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> {
    const actor = actorOf(req);
    if (!actor) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
    const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
    const body = ServiceConfirmationAnswerSchema.safeParse(req.body);
    if (!bookingId.success || !body.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Resposta inválida.');
    }
    try {
      const booking = await answerServiceConfirmationApplicationUseCase(
        actor,
        bookingId.data,
        body.data.answer
      );
      return res.status(200).json(toBuyerBooking(booking));
    } catch (error) {
      return handleBookingError(res, 'answerServiceConfirmation', error);
    }
  }
}
