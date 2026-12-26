import { bookingsApi } from '../../factory';
import type { OfferPayload, PartnerOffer } from '../../types/bookings';

export async function updateOfferUseCase(
  offerId: string,
  payload: Partial<OfferPayload>
): Promise<PartnerOffer> {
  return bookingsApi.updateOffer(offerId, payload);
}
