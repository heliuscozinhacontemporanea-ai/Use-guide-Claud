import { type NextFunction, type Response, Router } from 'express';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { verifyAuthToken } from '../../../infrastructure/auth/authMiddleware';
import { rateLimitByUser } from '../../../infrastructure/http/rateLimitByUser';
import { BookingPaymentController } from './bookingPaymentController';
import { BookingsController } from './bookingsController';
import { FleetDaysController } from './fleetDaysController';
import { PartnerOffersController } from './partnerOffersController';

// Operações com dinheiro recusam token revogado (AGENTS.md §7.3 item 3).
function verifyAuthTokenStrict(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return verifyAuthToken(req, res, next, { checkRevoked: true });
}

export const bookingsRouter = Router();
const TEN_MINUTES = 10 * 60_000;
bookingsRouter.get('/offers/:offerId/slots', BookingsController.listSlots);
bookingsRouter.get('/offers/:offerId/fleet-days/:date', FleetDaysController.publicDay);
bookingsRouter.post(
  '/',
  verifyAuthTokenStrict,
  rateLimitByUser('booking-create', 30, TEN_MINUTES),
  BookingsController.create
);
// O limite também impede tentar cupons um a um.
bookingsRouter.post(
  '/quotes',
  verifyAuthToken,
  rateLimitByUser('booking-quote', 30, TEN_MINUTES),
  BookingsController.quote
);
bookingsRouter.get('/me', verifyAuthToken, BookingsController.listMine);
bookingsRouter.get('/:bookingId', verifyAuthToken, BookingsController.get);
bookingsRouter.get(
  '/:bookingId/payment-status',
  verifyAuthToken,
  rateLimitByUser('payment-status', 180, TEN_MINUTES),
  BookingPaymentController.getStatus
);
bookingsRouter.post(
  '/:bookingId/payment-intent',
  verifyAuthTokenStrict,
  rateLimitByUser('booking-payment', 30, TEN_MINUTES),
  BookingPaymentController.resume
);
bookingsRouter.post(
  '/:bookingId/pay',
  verifyAuthTokenStrict,
  rateLimitByUser('purchase-pay', 30, TEN_MINUTES),
  BookingPaymentController.pay
);
bookingsRouter.post(
  '/:bookingId/expire',
  verifyAuthToken,
  rateLimitByUser('booking-expire', 30, TEN_MINUTES),
  BookingPaymentController.expire
);
// Desiste da cobrança no Stripe (§7.3 item 3).
bookingsRouter.post(
  '/:bookingId/release',
  verifyAuthTokenStrict,
  rateLimitByUser('booking-release', 30, TEN_MINUTES),
  BookingPaymentController.release
);
bookingsRouter.get('/:bookingId/check-in-code', verifyAuthToken, BookingsController.getCheckInCode);
bookingsRouter.get('/:bookingId/entry-pass', verifyAuthToken, BookingsController.getEntryPass);
bookingsRouter.get('/:bookingId/contact', verifyAuthToken, BookingsController.getContact);
bookingsRouter.put(
  '/:bookingId/participants/:unit',
  verifyAuthToken,
  BookingsController.setParticipantName
);
bookingsRouter.post('/:bookingId/cancel', verifyAuthTokenStrict, BookingsController.cancel);
bookingsRouter.post('/:bookingId/no-show', verifyAuthToken, BookingsController.markNoShow);
// "Não vou mais" é ausência sem reembolso (D27): token revogado não serve.
bookingsRouter.post(
  '/:bookingId/arrival-response',
  verifyAuthTokenStrict,
  BookingsController.respondToArrival
);
// Relato e resposta mexem no reembolso (D20): token revogado não serve.
bookingsRouter.post(
  '/:bookingId/provider-absent',
  verifyAuthTokenStrict,
  BookingsController.reportProviderAbsent
);
bookingsRouter.post(
  '/:bookingId/service-confirmation',
  verifyAuthTokenStrict,
  BookingsController.answerServiceConfirmation
);

export const partnerOffersRouter = Router();
partnerOffersRouter.use(verifyAuthToken);
partnerOffersRouter.get('/', PartnerOffersController.list);
partnerOffersRouter.post('/', PartnerOffersController.create);
partnerOffersRouter.patch('/:offerId', PartnerOffersController.update);
partnerOffersRouter.post('/:offerId/status', PartnerOffersController.setStatus);
partnerOffersRouter.get('/:offerId/slots', PartnerOffersController.listSlots);
partnerOffersRouter.get('/:offerId/fleet-days', FleetDaysController.list);
partnerOffersRouter.post('/:offerId/fleet-days', FleetDaysController.open);
partnerOffersRouter.post('/:offerId/slots', PartnerOffersController.createSlots);
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/cancel',
  verifyAuthTokenStrict,
  PartnerOffersController.cancelSlot
);
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/reschedule',
  verifyAuthTokenStrict,
  PartnerOffersController.rescheduleSlot
);
partnerOffersRouter.get('/:offerId/bookings', PartnerOffersController.listBookings);
partnerOffersRouter.get(
  '/:offerId/slots/:slotId/bookings',
  PartnerOffersController.listSlotBookings
);
// Check-in libera o repasse (D20): token revogado não serve.
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/check-ins',
  verifyAuthTokenStrict,
  PartnerOffersController.checkIn
);
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/arrival',
  verifyAuthToken,
  PartnerOffersController.recordSlotArrival
);
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/start',
  verifyAuthToken,
  PartnerOffersController.startSlotService
);
partnerOffersRouter.get(
  '/:offerId/slots/:slotId/contacts',
  PartnerOffersController.listSlotContacts
);
partnerOffersRouter.post(
  '/:offerId/bookings/:bookingId/arrival',
  verifyAuthToken,
  PartnerOffersController.recordArrival
);
partnerOffersRouter.post(
  '/:offerId/bookings/:bookingId/check-in-without-code',
  verifyAuthTokenStrict,
  PartnerOffersController.checkInWithoutCode
);
partnerOffersRouter.post(
  '/:offerId/bookings/:bookingId/absence-response',
  verifyAuthTokenStrict,
  PartnerOffersController.answerProviderAbsence
);
partnerOffersRouter.get(
  '/:offerId/entry-verification-keys',
  PartnerOffersController.entryVerificationKeys
);
partnerOffersRouter.post(
  '/:offerId/slots/:slotId/entry-check-ins',
  verifyAuthTokenStrict,
  PartnerOffersController.checkInEntry
);

/** Ações do estabelecimento que valem para todas as ofertas dele (D27). */
export const partnerEstablishmentsRouter = Router();
partnerEstablishmentsRouter.use(verifyAuthToken);
// Check-in libera o repasse (D20): token revogado não serve.
partnerEstablishmentsRouter.post(
  '/:guideItemId/check-ins',
  verifyAuthTokenStrict,
  PartnerOffersController.checkInByEstablishment
);
