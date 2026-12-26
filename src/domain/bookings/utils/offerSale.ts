import type { FeeSale } from '../../../shared/utils/platformFees';
import type { PublicOffer } from '../types/bookings';

/** De quem é a taxa e em que tabela a oferta entra (D57): entrada de atração vale como ingresso. */
export function offerSale(offer: Pick<PublicOffer, 'kind' | 'serviceFeeMode'>): FeeSale {
  return {
    family: offer.kind === 'private_entry' ? 'tickets' : 'services',
    mode: offer.serviceFeeMode,
  };
}
