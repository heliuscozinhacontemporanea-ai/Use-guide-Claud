import { freeCancellationHoursOf } from '../../../shared/kernel/cancellationPolicy';
import {
  cheapestCardSummary,
  type ListingCardSummary,
} from '../../../shared/kernel/listingCardSummary';
import { HOURLY_PRICE_OPTION_ID } from '../types/fleetTypes';
import {
  type BookableOffer,
  cancellationFamilyOf,
  feeFamilyOf,
  isFleetOffer,
} from '../types/bookingTypes';
import { type PlatformFeeConfig, saleFeesOf } from '../../../shared/kernel/platformFees';

function cheapest(amounts: number[]): number | null {
  return amounts.length > 0 ? Math.min(...amounts) : null;
}

/**
 * "A partir de" de uma oferta à venda (D37 item 10): a opção de preço mais barata, como o painel do
 * parceiro já mostra. Por veículo, o preço do veículo; só com horário personalizado, o preço da hora.
 */
export function offerCardSummary(offer: BookableOffer): ListingCardSummary | null {
  const options = offer.pricing.priceOptions;
  let price: number | null;
  let unit: ListingCardSummary['priceUnit'];
  if (isFleetOffer(offer)) {
    price = cheapest(
      options.filter((option) => option.id !== HOURLY_PRICE_OPTION_ID).map((o) => o.unitAmountMinor)
    );
    unit = 'vehicle';
    if (price === null) {
      price =
        options.find((option) => option.id === HOURLY_PRICE_OPTION_ID)?.unitAmountMinor ?? null;
      unit = 'hour';
    }
  } else {
    price = cheapest(options.map((option) => option.unitAmountMinor));
    unit = offer.sellingUnit === 'group' ? 'group' : 'person';
  }
  if (price === null) return null;
  const freeHours = freeCancellationHoursOf(
    cancellationFamilyOf(offer.kind),
    offer.cancellationPolicy
  );
  const custom = isFleetOffer(offer) ? offer.fleet?.custom : undefined;
  return {
    fromPriceMinor: price,
    priceUnit: unit,
    feeFamily: feeFamilyOf(offer.kind),
    serviceFeeMode: offer.serviceFeeMode,
    ...(unit === 'hour' && custom?.mode === 'hours' ? { minHours: custom.minHours } : {}),
    ...(offer.durationMinutes ? { durationMinutes: offer.durationMinutes } : {}),
    ...(freeHours !== null ? { freeCancellationHours: freeHours } : {}),
  };
}

/**
 * Resumo do anúncio: a oferta à venda mais barata para o comprador; sem oferta à venda, o cartão fica sem
 * preço. `fees` nulo (taxas não configuradas): compara só os preços, e a venda já responde 503.
 */
export function itemCardSummary(
  offers: readonly BookableOffer[],
  fees: PlatformFeeConfig | null
): ListingCardSummary | null {
  return cheapestCardSummary(
    offers
      .filter((offer) => offer.status === 'published')
      .flatMap((offer) => {
        const summary = offerCardSummary(offer);
        return summary ? [summary] : [];
      }),
    ({ fromPriceMinor, feeFamily, serviceFeeMode, minHours = 1 }) => {
      if (!fees) return fromPriceMinor;
      const saleMinor = fromPriceMinor * minHours;
      const { serviceFeeMinor } = saleFeesOf(
        [saleMinor],
        { family: feeFamily, mode: serviceFeeMode },
        fees
      );
      return (saleMinor + serviceFeeMinor) / minHours;
    }
  );
}
