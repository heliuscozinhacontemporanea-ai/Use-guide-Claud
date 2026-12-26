import { useTranslation } from 'react-i18next';
import { textFor } from '../../../../shared/utils/localizedText';
import { FullPrice } from '../../../../ui/components/purchases/FullPrice';
import { OfferDetails } from '../../../../ui/components/purchases/OfferDetails';
import type { PublicOffer } from '../../types/bookings';
import { offerSale } from '../../utils/offerSale';

/** Opções da oferta, por pessoa ou por grupo (D20), com o preço completo e o que ela inclui (D57). */
export function OfferPriceOptions({ offer }: { offer: PublicOffer }) {
  const { t, i18n } = useTranslation();
  const group = offer.sellingUnit === 'group';
  const sale = offerSale(offer);
  return (
    <div>
      <ul className="divide-y divide-line">
        {offer.pricing.priceOptions.map((option) => {
          const min = option.minQuantity ?? 1;
          const max = option.maxQuantity ?? offer.maxParticipantsPerBooking;
          const detail = group
            ? t('bookings.buyer.perGroup', { count: offer.groupMaxPeople ?? max })
            : max > min
              ? t('bookings.buyer.perPersonRange', { min, max })
              : t('bookings.buyer.perPerson');
          return (
            <li key={option.id} className="space-y-1 py-2.5 first:pt-0">
              <p className="text-body font-semibold text-ink">
                {textFor(option.label, i18n.language)}
              </p>
              <p className="text-meta text-ink-muted">{detail}</p>
              <FullPrice
                units={[{ priceMinor: option.unitAmountMinor, quantity: 1 }]}
                sale={sale}
              />
            </li>
          );
        })}
      </ul>
      {offer.description && (
        <OfferDetails name={textFor(offer.title, i18n.language)} text={offer.description} />
      )}
    </div>
  );
}
