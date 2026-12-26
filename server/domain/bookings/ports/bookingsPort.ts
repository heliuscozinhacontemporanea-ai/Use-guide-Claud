import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import type { TranslationResult } from '../../translation';
import type {
  AvailabilitySlot,
  BookableOffer,
  Booking,
  NewBooking,
  BookingCancellation,
  BookingCheckIn,
  BookingParticipant,
  BookingStatus,
  Page,
  PublicBookableOffer,
} from '../types/bookingTypes';
import type { FleetDay } from '../types/fleetTypes';

/** O que o Stripe confirmou: o valor recebido e como foi pago. */
export interface BookingPaymentFacts {
  amountMinor: number;
  paymentMethod?: PurchasePaymentMethod;
}

/** Abrir ou mudar um dia de uma oferta por veículo (F3b). */
export interface FleetDayChange {
  id: string;
  offerId: string;
  date: string;
  vehicles: number;
  opensAt?: string;
  closesAt?: string;
}

export interface PageRequest {
  cursor?: string | null;
  limit: number;
}

/**
 * Persistência do domínio. Toda operação que mexe em vagas é transacional no adapter;
 * toda mudança de status valida `canTransitionBooking` e grava auditoria.
 */
export interface BookingsPort {
  createOffer(offer: BookableOffer): Promise<void>;
  saveOffer(offer: BookableOffer): Promise<void>;
  getOffer(offerId: string): Promise<BookableOffer | null>;
  listOffersByOwner(ownerId: string): Promise<BookableOffer[]>;
  listPublishedOffersByGuideItem(guideItemId: string): Promise<BookableOffer[]>;
  /** Todas as ofertas do item do guia, em qualquer situação (exclusão do anúncio). */
  listOffersByGuideItem(guideItemId: string): Promise<BookableOffer[]>;
  /** Se a oferta tem reserva aguardando pagamento ou confirmada. */
  hasActiveBookings(offerId: string): Promise<boolean>;
  upsertPublicOfferProjection(offer: PublicBookableOffer): Promise<void>;
  deletePublicOfferProjection(offerId: string): Promise<void>;
  /** Ofertas com a descrição esperando tradução, as mais antigas primeiro. */
  listOffersToTranslate(nowIso: string, limit: number): Promise<BookableOffer[]>;
  /** Grava a rodada só se o texto não mudou desde a leitura; devolve a oferta que ficou. */
  settleOfferTranslation(offerId: string, result: TranslationResult): Promise<BookableOffer | null>;

  /**
   * Abre ou muda dias de ofertas por veículo numa transação; recusa baixar os veículos de um dia abaixo
   * do que já está reservado ao mesmo tempo (`VEHICLES_BELOW_BOOKED`).
   */
  saveFleetDays(changes: FleetDayChange[]): Promise<FleetDay[]>;
  getFleetDay(dayId: string): Promise<FleetDay | null>;
  listFleetDays(offerId: string, fromDate: string, toDate: string): Promise<FleetDay[]>;

  /** Cria só os horários cujo ID ainda não existe; devolve os criados. */
  createSlots(slots: AvailabilitySlot[]): Promise<AvailabilitySlot[]>;
  getSlot(slotId: string): Promise<AvailabilitySlot | null>;
  listSlots(offerId: string, fromIso: string, toIso: string): Promise<AvailabilitySlot[]>;
  cancelSlot(slotId: string, by: 'partner' | 'admin'): Promise<void>;
  /** Grava o início do serviço se ainda não houver; devolve o horário como ficou (C4). */
  startSlot(slotId: string, startedAt: string, actorUid: string): Promise<AvailabilitySlot>;
  /** Muda o horário e leva as reservas ativas junto, na mesma transação; devolve as reservas movidas. */
  rescheduleSlot(params: {
    slotId: string;
    startsAt: string;
    endsAt?: string;
    actorUid: string;
    reason: string;
  }): Promise<Booking[]>;

  /**
   * Sorteia o número da compra. Idempotente pelo ID da reserva; lança INSUFFICIENT_CAPACITY ou SLOT_UNAVAILABLE. Reserva por veículo
   * (`booking.fleet`): ocupa o dia e usa ou cria o horário de serviço; o ID do horário volta na reserva.
   */
  reserveCapacityAndCreateBooking(
    booking: NewBooking,
    participants: BookingParticipant[]
  ): Promise<Booking>;
  /**
   * Grava o valor recebido e a taxa de transação. Idempotente: a que já foi paga devolve a atual.
   * Pagamento que não pode ser aceito → LATE_PAYMENT_REJECTED.
   */
  confirmBookingAndCommitCapacity(
    bookingId: string,
    payment: BookingPaymentFacts
  ): Promise<Booking>;
  /** Devolve as vagas (reservadas ou vendidas, conforme o status atual) e muda o status. */
  releaseCapacityAndSetStatus(params: {
    bookingId: string;
    to: 'expired' | 'canceled';
    actorUid: string;
    reason: string;
    cancellation?: BookingCancellation;
  }): Promise<Booking>;
  setBookingStatus(params: {
    bookingId: string;
    to: BookingStatus;
    actorUid: string;
    reason: string;
  }): Promise<Booking>;
  /** Só auditoria, sem mudar status (ex: pagamento recusado que ainda pode ser tentado de novo). */
  recordBookingAudit(bookingId: string, actorUid: string, reason: string): Promise<void>;

  /**
   * Grava check-ins de unidades numa transação: só reserva confirmada ou concluída; unidade que já tem
   * check-in fica como está (repetir não cria outro).
   */
  recordCheckIns(bookingId: string, checkIns: BookingCheckIn[]): Promise<Booking>;
  /**
   * Grava o nome da pessoa de uma unidade numa transação; `change` recebe o atual (ou null) e devolve o
   * novo, ou lança para recusar.
   */
  setParticipant(
    bookingId: string,
    unit: number,
    change: (current: BookingParticipant | null) => BookingParticipant
  ): Promise<BookingParticipant>;
  /** Códigos errados no horário desde `sinceIso`, contados no Firestore (o Cloud Run não guarda estado). */
  countCheckInFailures(slotId: string, sinceIso: string, actorUid?: string): Promise<number>;
  addCheckInFailure(slotId: string, actorUid: string, atIso: string): Promise<void>;

  /**
   * Muda a reserva numa transação: `change` recebe o estado atual e devolve o novo, ou null para não
   * gravar nada (idempotência); pode lançar para recusar. Grava auditoria com `reason`.
   */
  updateBooking(
    bookingId: string,
    change: (current: Booking) => Booking | null,
    audit: { actorUid: string; reason: string }
  ): Promise<Booking>;
  /** Reservas com prazo (`deadline.at`) vencido até `nowIso`, do mais antigo para o mais novo. */
  listBookingsWithDeadlineBefore(nowIso: string, limit: number): Promise<Booking[]>;

  /** Reservas com endereço de busca a apagar até `nowIso` (D20, §7.5). */
  listBookingsWithPersonalDataEraseBefore(nowIso: string, limit: number): Promise<Booking[]>;
  /** Apaga os nomes dos participantes da reserva (exclusão de conta, §7.5). */
  deleteParticipants(bookingId: string): Promise<void>;

  getBooking(bookingId: string): Promise<Booking | null>;
  /** Várias reservas de uma vez (relatórios); as que não existem ficam de fora. */
  getBookings(bookingIds: string[]): Promise<Booking[]>;
  getParticipants(bookingId: string): Promise<BookingParticipant[]>;
  listBookingsByBuyer(buyerId: string, page: PageRequest): Promise<Page<Booking>>;
  listBookingsByOffer(offerId: string, page: PageRequest): Promise<Page<Booking>>;
  listBookingsBySlot(slotId: string): Promise<Booking[]>;
  listExpiredPendingBookings(nowIso: string, limit: number): Promise<Booking[]>;
  listConfirmedBookingsStartedBefore(nowIso: string, limit: number): Promise<Booking[]>;
  /** Reservas confirmadas que começam em [fromIso, toIso) — lembretes (D25). */
  listConfirmedBookingsStartingBetween(
    fromIso: string,
    toIso: string,
    limit: number
  ): Promise<Booking[]>;
}
