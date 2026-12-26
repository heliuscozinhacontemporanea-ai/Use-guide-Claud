import type {
  AvailabilitySlot,
  BookableOffer,
  Booking,
  BookingDetails,
  BookingStatus,
  UnitCheckInResult,
} from '../../../domain/bookings';

/** Saída por allowlist (AGENTS.md §7.9 regra 4): nunca o documento inteiro. */
export function toBuyerBooking(booking: Booking, serviceStartedAt: string | null = null) {
  return {
    id: booking.id,
    code: booking.code,
    offerId: booking.offerId,
    slotId: booking.slotId,
    guideItemId: booking.guideItemId,
    kind: booking.kind,
    status: booking.status as BookingStatus,
    lines: booking.lines,
    participantsCount: booking.participantsCount,
    subtotalMinor: booking.subtotalMinor,
    discountMinor: booking.discountMinor,
    serviceFeeMinor: booking.serviceFeeMinor,
    paymentFeeMinor: booking.paymentFeeMinor,
    paymentMethod: booking.paymentMethod ?? null,
    totalMinor: booking.totalMinor,
    expiresAt: booking.expiresAt,
    offer: {
      title: booking.offerSnapshot.title,
      description: booking.offerSnapshot.description ?? null,
      startsAt: booking.offerSnapshot.startsAt,
      durationMinutes: booking.offerSnapshot.durationMinutes ?? null,
      meetingPoint: booking.offerSnapshot.meetingPoint ?? null,
      cancellationPolicy: booking.offerSnapshot.cancellationPolicy,
      timeZone: booking.offerSnapshot.timeZone ?? null,
      city: booking.offerSnapshot.city ?? null,
    },
    cancellation: booking.cancellation
      ? {
          by: booking.cancellation.by,
          refundPercent: booking.cancellation.refundPercent,
          refundAmountMinor: booking.cancellation.refundAmountMinor,
          at: booking.cancellation.at,
        }
      : null,
    rescheduledAt: booking.rescheduledAt ?? null,
    pickupAddress: booking.pickupAddress ?? null,
    // Por unidade, sem quem fez o check-in (allowlist, §7.9 regra 4).
    checkIns: (booking.checkIns ?? []).map((checkIn) => ({
      unit: checkIn.unit,
      at: checkIn.at,
      method: checkIn.method,
    })),
    businessName: booking.offerSnapshot.businessName ?? null,
    sellingUnit: booking.offerSnapshot.sellingUnit ?? 'person',
    groupMaxPeople: booking.offerSnapshot.groupMaxPeople ?? null,
    requiresParticipantNames: booking.offerSnapshot.requiresParticipantNames ?? false,
    arrivedAt: booking.arrival?.at ?? null,
    // "Iniciar serviço" do prestador (C4); só vem nas leituras da reserva.
    serviceStartedAt,
    // "Estou chegando" ou "Não vou mais" ao aviso "chegou" (D27).
    arrivalResponse: booking.arrivalResponse ?? null,
    providerAbsence: booking.providerAbsence
      ? {
          reportedAt: booking.providerAbsence.reportedAt,
          respondBy: booking.providerAbsence.respondBy,
          answer: booking.providerAbsence.answer ?? null,
          resolution: booking.providerAbsence.resolution ?? null,
        }
      : null,
    serviceConfirmation: booking.serviceConfirmation
      ? {
          askedAt: booking.serviceConfirmation.askedAt,
          answerBy: booking.serviceConfirmation.answerBy,
          answer: booking.serviceConfirmation.answer ?? null,
          resolution: booking.serviceConfirmation.resolution ?? null,
        }
      : null,
    createdAt: booking.createdAt,
  };
}

/** O parceiro vê também a taxa (para conferir o repasse), mas não o comprador além do ID. */
export function toSellerBooking(booking: Booking, serviceStartedAt: string | null = null) {
  return {
    ...toBuyerBooking(booking, serviceStartedAt),
    buyerId: booking.buyerId,
    platformFeeMinor: booking.platformFeeMinor,
  };
}

export function toBookingDetails(
  details: BookingDetails,
  viewerUid: string,
  viewerIsAdmin: boolean,
  serviceStartedAt: string | null = null
) {
  const isSeller = details.booking.sellerPartnerId === viewerUid;
  return {
    ...(isSeller || viewerIsAdmin
      ? toSellerBooking(details.booking, serviceStartedAt)
      : toBuyerBooking(details.booking, serviceStartedAt)),
    participants: details.participants.map((participant) => ({
      name: participant.name,
      isLeadContact: participant.isLeadContact,
    })),
  };
}

export function toPartnerOffer(offer: BookableOffer) {
  const { ownerId: _owner, partnerId: _partner, ...rest } = offer;
  return rest;
}

export function toPartnerSlot(slot: AvailabilitySlot) {
  return {
    id: slot.id,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt ?? null,
    capacityTotal: slot.capacityTotal,
    capacityReserved: slot.capacityReserved,
    capacitySold: slot.capacitySold,
    status: slot.status,
  };
}

/** Check-in de uma unidade: a reserva, qual unidade, o nome (entrada nominal) e se já tinha entrado. */
/**
 * Entrada liberada por alguém da equipe da portaria (C1): só o que a tela da portaria mostra, sem
 * valores, comprador nem contato.
 */
export function toGateUnitCheckIn(result: UnitCheckInResult) {
  const { booking } = result;
  return {
    booking: {
      id: booking.id,
      offerId: booking.offerId,
      slotId: booking.slotId,
      kind: booking.kind,
      status: booking.status as BookingStatus,
      participantsCount: booking.participantsCount,
      sellingUnit: booking.offerSnapshot.sellingUnit ?? 'person',
      checkIns: (booking.checkIns ?? []).map((checkIn) => ({
        unit: checkIn.unit,
        at: checkIn.at,
        method: checkIn.method,
      })),
    },
    unit: result.unit,
    name: result.name,
    alreadyCheckedIn: result.alreadyCheckedIn,
    checkedInAt: result.checkedInAt,
  };
}

export function toUnitCheckIn(result: UnitCheckInResult) {
  return {
    booking: toSellerBooking(result.booking),
    unit: result.unit,
    name: result.name,
    alreadyCheckedIn: result.alreadyCheckedIn,
    checkedInAt: result.checkedInAt,
  };
}
