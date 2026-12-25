import type { ResumeCheck } from '../../../../shared/utils/resumePurchase';
import type { BookingSummary, PublicOffer } from '../../types/bookings';
import { placeDateKey } from '../../utils/dates';
import { fleetQuote } from '../../utils/fleetSelection';
import { fleetSelectionOf, type KeptBooking, type KeptFleet } from '../../utils/keptBooking';
import { isFleetOffer } from '../../utils/offerKindByCategory';
import { getPublicFleetDayUseCase } from './getPublicFleetDayUseCase';
import { listAvailableSlotsUseCase } from './listAvailableSlotsUseCase';
import { listPublishedOffersForItemUseCase } from './listPublishedOffersForItemUseCase';

export type BookingResumeCheck = ResumeCheck<KeptBooking | KeptFleet>;

function outcome(free: number, wanted: number, choice: KeptBooking | KeptFleet) {
  if (free >= wanted) return { state: 'open' as const, choice };
  return { state: free > 0 ? ('tooFew' as const) : ('soldOut' as const) };
}

async function checkFleet(
  booking: BookingSummary,
  offer: PublicOffer,
  wanted: number
): Promise<BookingResumeCheck> {
  const date = placeDateKey(booking.offer.startsAt, offer.timeZone);
  const day = await getPublicFleetDayUseCase(offer.id, date);
  const selection = fleetSelectionOf(booking, day);
  const free = fleetQuote(offer, day, selection)?.free ?? 0;
  return outcome(free, wanted, { date, selection, vehicles: wanted });
}

async function checkSlot(
  booking: BookingSummary,
  offer: PublicOffer,
  wanted: number
): Promise<BookingResumeCheck> {
  const startsMs = Date.parse(booking.offer.startsAt);
  const slots = await listAvailableSlotsUseCase(
    offer.id,
    new Date(startsMs).toISOString(),
    new Date(startsMs + 60_000).toISOString()
  );
  const slot = slots.find(({ id }) => id === booking.slotId) ?? null;
  return outcome(slot?.available ?? 0, wanted, {
    slot,
    quantities: Object.fromEntries(
      booking.lines.map(({ priceOptionId, quantity }) => [priceOptionId, quantity])
    ),
  });
}

/** A reserva que ficou pela metade ainda tem lugar? Devolve a escolha pronta para o anúncio (D56). */
export async function checkBookingResumeUseCase(
  booking: BookingSummary
): Promise<BookingResumeCheck> {
  const offers = await listPublishedOffersForItemUseCase(booking.guideItemId);
  const offer = offers.find(({ id }) => id === booking.offerId);
  if (!offer) return { state: 'soldOut' };
  const wanted = booking.lines.reduce((sum, { quantity }) => sum + quantity, 0);
  return isFleetOffer(offer)
    ? checkFleet(booking, offer, wanted)
    : checkSlot(booking, offer, wanted);
}
