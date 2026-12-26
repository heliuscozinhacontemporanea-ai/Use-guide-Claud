import type { Response } from 'express';
import { expireBookingApplicationUseCase } from '../../../application/usecases/bookings/expireBookingApplicationUseCase';
import { payBookingApplicationUseCase } from '../../../application/usecases/bookings/payBookingApplicationUseCase';
import { releaseBookingByBuyerApplicationUseCase } from '../../../application/usecases/bookings/releaseBookingByBuyerApplicationUseCase';
import { resumeBookingPaymentApplicationUseCase } from '../../../application/usecases/bookings/resumeBookingPaymentApplicationUseCase';
import { getBookingPaymentStatusApplicationUseCase } from '../../../application/usecases/purchases/getBookingPaymentStatusApplicationUseCase';
import type { BookingActor } from '../../../domain/bookings';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { respondToPayment } from '../purchases/respondToPayment';
import { handleBookingError, sendError } from './bookingHttpErrors';
import { DocumentIdSchema } from './schemas/bookingSchemas';

async function respond(
  req: AuthenticatedRequest,
  res: Response,
  operation: string,
  run: (actor: BookingActor, bookingId: string) => Promise<Response>
): Promise<Response> {
  if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Não autenticado.');
  const bookingId = DocumentIdSchema.safeParse(req.params.bookingId);
  if (!bookingId.success) return sendError(res, 404, 'NOT_FOUND', 'Reserva não encontrada.');
  try {
    return await run({ uid: req.user.uid, admin: req.user.admin === true }, bookingId.data);
  } catch (error) {
    return handleBookingError(res, operation, error);
  }
}

/** Pagamento de uma reserva já criada: em que ponto está, tentar de novo, desistir e tempo encerrado. */
export class BookingPaymentController {
  static getStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    return respond(req, res, 'paymentStatus', async (actor, bookingId) => {
      const status = await getBookingPaymentStatusApplicationUseCase(actor, bookingId);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json({ data: status });
    });
  }

  static resume(req: AuthenticatedRequest, res: Response): Promise<Response> {
    return respond(req, res, 'resumePayment', async (actor, bookingId) =>
      res.status(200).json(await resumeBookingPaymentApplicationUseCase(actor, bookingId))
    );
  }

  static pay(req: AuthenticatedRequest, res: Response): Promise<Response> {
    return respond(req, res, 'pay', (actor, bookingId) =>
      respondToPayment(res, req.body, (input, appUrl) =>
        payBookingApplicationUseCase(actor, bookingId, input, appUrl)
      )
    );
  }

  static expire(req: AuthenticatedRequest, res: Response): Promise<Response> {
    return respond(req, res, 'expire', async (actor, bookingId) => {
      await expireBookingApplicationUseCase(actor, bookingId);
      return res.status(204).send();
    });
  }

  static release(req: AuthenticatedRequest, res: Response): Promise<Response> {
    return respond(req, res, 'release', async (actor, bookingId) => {
      await releaseBookingByBuyerApplicationUseCase(actor, bookingId);
      return res.status(204).send();
    });
  }
}
