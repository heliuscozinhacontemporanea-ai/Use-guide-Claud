import { settleTranslation, type TranslationResult } from '../../translation';
import { BookingDomainError, bookingDisputedError } from '../errors/bookingDomainError';
import type {
  BookingPaymentFacts,
  BookingsPort,
  FleetDayChange,
  PageRequest,
} from '../ports/bookingsPort';
import {
  type AvailabilitySlot,
  type BookableOffer,
  type Booking,
  type NewBooking,
  type BookingCancellation,
  type BookingCheckIn,
  type BookingParticipant,
  type BookingStatus,
  canTransitionBooking,
  followsSlotDate,
  type Page,
  type PublicBookableOffer,
  wasBookingPaid,
  withBookingStatus,
} from '../types/bookingTypes';
import type { FleetDay } from '../types/fleetTypes';
import {
  canHoldAgain,
  fleetServiceEndsAt,
  holdFleetBooking,
  releaseFleetBooking,
  resizeFleetDay,
} from '../utils/fleetLedger';
import { fleetSlotKey } from '../utils/fleetTime';
import { rescheduleFleetHolds } from '../utils/fleetReschedule';
import { withPaymentFacts } from '../utils/paidBooking';
import { newCheckIns } from '../utils/serviceProof';

/** Usado SOMENTE por testes (AGENTS.md §2.2 item 7): mesmas regras de vagas do adapter do Firestore. */
export class InMemoryBookingsAdapter implements BookingsPort {
  readonly offers = new Map<string, BookableOffer>();
  readonly publicOffers = new Map<string, PublicBookableOffer>();
  readonly slots = new Map<string, AvailabilitySlot>();
  readonly bookings = new Map<string, Booking>();
  readonly participants = new Map<string, BookingParticipant[]>();
  readonly audit: Array<{ bookingId: string; reason: string }> = [];
  readonly fleetDays = new Map<string, FleetDay>();
  private slotCounter = 0;

  async saveFleetDays(changes: FleetDayChange[]) {
    const now = new Date().toISOString();
    const days = changes.map((change) => {
      const current = this.fleetDays.get(change.id);
      const window = {
        ...(change.opensAt ? { opensAt: change.opensAt } : {}),
        ...(change.closesAt ? { closesAt: change.closesAt } : {}),
      };
      return current
        ? { ...resizeFleetDay(current, change.vehicles, now), ...window }
        : { ...change, ...window, holds: [], slotIndex: {}, createdAt: now, updatedAt: now };
    });
    for (const day of days) this.fleetDays.set(day.id, day);
    return days;
  }
  async getFleetDay(dayId: string) {
    return this.fleetDays.get(dayId) ?? null;
  }
  async listFleetDays(offerId: string, fromDate: string, toDate: string) {
    return [...this.fleetDays.values()]
      .filter((day) => day.offerId === offerId && day.date >= fromDate && day.date <= toDate)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async createOffer(offer: BookableOffer) {
    this.offers.set(offer.id, offer);
  }
  async saveOffer(offer: BookableOffer) {
    this.offers.set(offer.id, offer);
  }
  async getOffer(offerId: string) {
    return this.offers.get(offerId) ?? null;
  }
  async listOffersByOwner(ownerId: string) {
    return [...this.offers.values()].filter((offer) => offer.ownerId === ownerId);
  }
  async listPublishedOffersByGuideItem(guideItemId: string) {
    return [...this.offers.values()].filter(
      (offer) => offer.guideItemId === guideItemId && offer.status === 'published'
    );
  }
  async listOffersByGuideItem(guideItemId: string) {
    return [...this.offers.values()].filter((offer) => offer.guideItemId === guideItemId);
  }
  async hasActiveBookings(offerId: string) {
    return [...this.bookings.values()].some(
      (b) => b.offerId === offerId && (b.status === 'pending_payment' || b.status === 'confirmed')
    );
  }
  async upsertPublicOfferProjection(offer: PublicBookableOffer) {
    this.publicOffers.set(offer.id, offer);
  }
  async deletePublicOfferProjection(offerId: string) {
    this.publicOffers.delete(offerId);
  }
  async listOffersToTranslate(nowIso: string, limit: number) {
    return [...this.offers.values()]
      .filter((offer) => offer.translationDueAt && offer.translationDueAt <= nowIso)
      .slice(0, limit);
  }
  async settleOfferTranslation(offerId: string, result: TranslationResult) {
    const offer = this.offers.get(offerId);
    const settled = offer && settleTranslation(offer.description, result);
    if (!settled) return null;
    const { text, ...queue } = settled;
    const updated = { ...offer, ...(text ? { description: text } : {}), ...queue };
    this.offers.set(offerId, updated);
    return updated;
  }
  async createSlots(slots: AvailabilitySlot[]) {
    const created = slots.filter((slot) => !this.slots.has(slot.id));
    for (const slot of created) this.slots.set(slot.id, { ...slot });
    return created;
  }
  async getSlot(slotId: string) {
    return this.slots.get(slotId) ?? null;
  }
  async listSlots(offerId: string, fromIso: string, toIso: string) {
    return [...this.slots.values()]
      .filter(
        (slot) => slot.offerId === offerId && slot.startsAt >= fromIso && slot.startsAt <= toIso
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }
  async cancelSlot(slotId: string, by: 'partner' | 'admin') {
    const slot = this.slots.get(slotId);
    if (slot) this.slots.set(slotId, { ...slot, status: 'canceled', canceledBy: by });
  }

  async startSlot(slotId: string, startedAt: string, actorUid: string) {
    const slot = this.slots.get(slotId);
    if (!slot) throw new BookingDomainError('NOT_FOUND', 'Horário não encontrado.');
    if (!slot.startedAt) this.slots.set(slotId, { ...slot, startedAt, startedByUid: actorUid });
    return this.slots.get(slotId) as AvailabilitySlot;
  }

  async rescheduleSlot(params: {
    slotId: string;
    startsAt: string;
    endsAt?: string;
    actorUid: string;
    reason: string;
  }): Promise<Booking[]> {
    const slot = this.slots.get(params.slotId);
    if (!slot) throw new BookingDomainError('NOT_FOUND', 'Horário não encontrado.');
    const at = new Date().toISOString();
    if (slot.fleetDayId) {
      const offer = this.offers.get(slot.offerId);
      const active = [...this.bookings.values()].filter(
        (booking) => booking.slotId === slot.id && followsSlotDate(booking)
      );
      const plan = rescheduleFleetHolds({
        slot,
        bookings: active,
        startsAt: params.startsAt,
        timeZone: offer?.timeZone,
        days: (id) => this.fleetDays.get(id) ?? null,
        now: at,
      });
      for (const day of plan.days) this.fleetDays.set(day.id, day);
      this.slots.set(slot.id, plan.slot);
      for (const booking of plan.bookings) {
        this.bookings.set(booking.id, { ...booking, rescheduledAt: at, updatedAt: at });
      }
      return plan.bookings.map((booking) => ({ ...booking, rescheduledAt: at, updatedAt: at }));
    }
    this.slots.set(slot.id, {
      ...slot,
      startsAt: params.startsAt,
      endsAt: params.endsAt,
      updatedAt: at,
    });
    const moved: Booking[] = [];
    for (const booking of this.bookings.values()) {
      if (booking.slotId !== slot.id) continue;
      if (!followsSlotDate(booking)) continue;
      const updated: Booking = {
        ...booking,
        offerSnapshot: { ...booking.offerSnapshot, startsAt: params.startsAt },
        rescheduledAt: at,
        updatedAt: at,
      };
      this.bookings.set(booking.id, updated);
      moved.push(updated);
    }
    return moved;
  }

  private available(slot: AvailabilitySlot) {
    return slot.capacityTotal - slot.capacityReserved - slot.capacitySold;
  }

  async reserveCapacityAndCreateBooking(draft: NewBooking, participants: BookingParticipant[]) {
    const existing = this.bookings.get(draft.id);
    if (existing) return existing;
    const booking: Booking = {
      ...draft,
      code: `UG-7K4M-${String(9000 + this.bookings.size).replace(/[01]/g, 'X')}`,
    };
    if (booking.fleet) {
      const day = this.fleetDays.get(booking.fleet.dayId) ?? null;
      const key = fleetSlotKey(booking.offerSnapshot.startsAt, fleetServiceEndsAt(booking));
      const slotId = day?.slotIndex[key];
      this.slotCounter += 1;
      const result = holdFleetBooking({
        day,
        booking,
        existingSlot: slotId ? (this.slots.get(slotId) ?? null) : null,
        newSlotId: `slot_${this.slotCounter}`,
        now: new Date().toISOString(),
      });
      this.slots.set(result.slot.id, result.slot);
      this.fleetDays.set(result.day.id, result.day);
      const created = { ...booking, slotId: result.slot.id };
      this.bookings.set(created.id, created);
      this.participants.set(created.id, participants);
      return created;
    }
    const slot = this.slots.get(booking.slotId);
    if (!slot) throw new BookingDomainError('NOT_FOUND', 'Horário não encontrado.');
    if (slot.status !== 'open')
      throw new BookingDomainError('SLOT_UNAVAILABLE', 'Horário indisponível.');
    if (this.available(slot) < booking.participantsCount) {
      throw new BookingDomainError('INSUFFICIENT_CAPACITY', 'Vagas insuficientes.');
    }
    slot.capacityReserved += booking.participantsCount;
    this.bookings.set(booking.id, booking);
    this.participants.set(booking.id, participants);
    return booking;
  }

  async confirmBookingAndCommitCapacity(bookingId: string, payment: BookingPaymentFacts) {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    if (wasBookingPaid(booking)) return booking;
    const slot = this.slots.get(booking.slotId);
    if (!slot) throw new BookingDomainError('NOT_FOUND', 'Horário não encontrado.');
    if (booking.status === 'pending_payment') {
      slot.capacityReserved -= booking.participantsCount;
      slot.capacitySold += booking.participantsCount;
    } else if (
      booking.status === 'expired' &&
      slot.status === 'open' &&
      (booking.fleet
        ? canHoldAgain(this.fleetDays.get(booking.fleet.dayId) ?? null, booking)
        : this.available(slot) >= booking.participantsCount)
    ) {
      slot.capacitySold += booking.participantsCount;
      const day = booking.fleet && this.fleetDays.get(booking.fleet.dayId);
      if (day && booking.fleet) {
        const { startsAt, endsAt } = booking.fleet;
        day.holds.push({ bookingId, startsAt, endsAt, units: booking.participantsCount });
      }
    } else {
      throw new BookingDomainError('LATE_PAYMENT_REJECTED', 'Pagamento não aceito.');
    }
    const confirmed: Booking = {
      ...withPaymentFacts(booking, payment),
      status: 'confirmed',
      expiresAt: null,
    };
    this.bookings.set(bookingId, confirmed);
    return confirmed;
  }

  async releaseCapacityAndSetStatus(params: {
    bookingId: string;
    to: 'expired' | 'canceled';
    actorUid: string;
    reason: string;
    cancellation?: BookingCancellation;
  }) {
    const booking = this.bookings.get(params.bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    if (booking.status === params.to) return booking;
    if (!canTransitionBooking(booking.status, params.to)) {
      throw new BookingDomainError('INVALID_TRANSITION', 'Mudança não permitida.');
    }
    const slot = this.slots.get(booking.slotId);
    if (slot) {
      if (booking.status === 'pending_payment') slot.capacityReserved -= booking.participantsCount;
      else slot.capacitySold -= booking.participantsCount;
    }
    const day = booking.fleet && this.fleetDays.get(booking.fleet.dayId);
    if (day) {
      this.fleetDays.set(day.id, releaseFleetBooking(day, booking.id, new Date().toISOString()));
    }
    const updated: Booking = {
      ...booking,
      status: params.to,
      expiresAt: null,
      ...(params.cancellation ? { cancellation: params.cancellation } : {}),
    };
    this.bookings.set(booking.id, updated);
    this.audit.push({ bookingId: booking.id, reason: params.reason });
    return updated;
  }

  async setBookingStatus(params: {
    bookingId: string;
    to: BookingStatus;
    actorUid: string;
    reason: string;
  }) {
    const booking = this.bookings.get(params.bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    if (booking.status === params.to) return booking;
    if (!canTransitionBooking(booking.status, params.to)) {
      throw new BookingDomainError('INVALID_TRANSITION', 'Mudança não permitida.');
    }
    const updated = withBookingStatus(booking, params.to);
    this.bookings.set(booking.id, updated);
    this.audit.push({ bookingId: booking.id, reason: params.reason });
    return updated;
  }

  async recordBookingAudit(bookingId: string, _actorUid: string, reason: string) {
    this.audit.push({ bookingId, reason });
  }
  readonly checkInFailures: Array<{ slotId: string; actorUid: string; at: string }> = [];

  async recordCheckIns(bookingId: string, checkIns: BookingCheckIn[]) {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    const added = newCheckIns(booking, checkIns);
    if (added.length === 0) return booking;
    if (booking.status === 'disputed') throw bookingDisputedError();
    if (booking.status !== 'confirmed' && booking.status !== 'completed') {
      throw new BookingDomainError('INVALID_TRANSITION', 'Esta reserva não aceita check-in.');
    }
    const updated: Booking = { ...booking, checkIns: [...(booking.checkIns ?? []), ...added] };
    this.bookings.set(bookingId, updated);
    this.audit.push({ bookingId, reason: 'checked_in' });
    return updated;
  }
  async setParticipant(
    bookingId: string,
    unit: number,
    change: (current: BookingParticipant | null) => BookingParticipant
  ) {
    const list = [...(this.participants.get(bookingId) ?? [])];
    const next = change(list[unit] ?? null);
    list[unit] = next;
    this.participants.set(bookingId, list);
    return next;
  }
  async updateBooking(
    bookingId: string,
    change: (current: Booking) => Booking | null,
    audit: { actorUid: string; reason: string }
  ) {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new BookingDomainError('NOT_FOUND', 'Reserva não encontrada.');
    const updated = change(booking);
    if (!updated) return booking;
    this.bookings.set(bookingId, updated);
    this.audit.push({ bookingId, reason: audit.reason });
    return updated;
  }
  async listBookingsWithDeadlineBefore(nowIso: string, limit: number) {
    return [...this.bookings.values()]
      .filter((b) => b.deadline && b.deadline.at <= nowIso)
      .sort((a, b) => (a.deadline?.at ?? '').localeCompare(b.deadline?.at ?? ''))
      .slice(0, limit);
  }
  async listBookingsWithPersonalDataEraseBefore(nowIso: string, limit: number) {
    return [...this.bookings.values()]
      .filter((b) => b.personalDataEraseAt && b.personalDataEraseAt <= nowIso)
      .slice(0, limit);
  }
  async deleteParticipants(bookingId: string) {
    this.participants.delete(bookingId);
  }
  async countCheckInFailures(slotId: string, sinceIso: string, actorUid?: string) {
    return this.checkInFailures.filter(
      (f) => f.slotId === slotId && f.at >= sinceIso && (!actorUid || f.actorUid === actorUid)
    ).length;
  }
  async addCheckInFailure(slotId: string, actorUid: string, at: string) {
    this.checkInFailures.push({ slotId, actorUid, at });
  }

  async getBooking(bookingId: string) {
    return this.bookings.get(bookingId) ?? null;
  }
  async getBookings(bookingIds: string[]) {
    return bookingIds.flatMap((id) => this.bookings.get(id) ?? []);
  }
  async getParticipants(bookingId: string) {
    return this.participants.get(bookingId) ?? [];
  }

  private page(items: Booking[], page: PageRequest): Page<Booking> {
    const sorted = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = page.cursor ? sorted.findIndex((item) => item.id === page.cursor) + 1 : 0;
    const data = sorted.slice(start, start + page.limit);
    return {
      data,
      nextCursor: start + page.limit < sorted.length ? (data.at(-1)?.id ?? null) : null,
    };
  }
  async listBookingsByBuyer(buyerId: string, page: PageRequest) {
    return this.page(
      [...this.bookings.values()].filter((b) => b.buyerId === buyerId),
      page
    );
  }
  async listBookingsByOffer(offerId: string, page: PageRequest) {
    return this.page(
      [...this.bookings.values()].filter((b) => b.offerId === offerId),
      page
    );
  }
  async listBookingsBySlot(slotId: string) {
    return [...this.bookings.values()].filter((b) => b.slotId === slotId);
  }
  async listExpiredPendingBookings(nowIso: string, limit: number) {
    return [...this.bookings.values()]
      .filter(
        (b) => b.status === 'pending_payment' && b.expiresAt !== null && b.expiresAt <= nowIso
      )
      .slice(0, limit);
  }
  async listConfirmedBookingsStartedBefore(nowIso: string, limit: number) {
    return [...this.bookings.values()]
      .filter((b) => b.status === 'confirmed' && b.offerSnapshot.startsAt <= nowIso)
      .slice(0, limit);
  }
  async listConfirmedBookingsStartingBetween(fromIso: string, toIso: string, limit: number) {
    return [...this.bookings.values()]
      .filter(
        (b) =>
          b.status === 'confirmed' &&
          b.offerSnapshot.startsAt >= fromIso &&
          b.offerSnapshot.startsAt < toIso
      )
      .slice(0, limit);
  }
}
