import { useTranslation } from 'react-i18next';
import type { PublicOffer } from '../../types/bookings';
import { formatMinor } from '../../utils/money';
import { textFor } from '../../../../shared/utils/localizedText';

/** Opções de preço da oferta, como o parceiro cadastrou: por pessoa ou por grupo (D20). */
export function OfferPriceOptions({ offer }: { offer: PublicOffer }) {
  const { t, i18n } = useTranslation();
  const group = offer.sellingUnit === 'group';
  return (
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
          <li
            key={option.id}
            className="py-2.5 first:pt-0 flex flex-wrap items-center justify-between gap-x-3"
          >
            <span className="min-w-[min(8rem,100%)] flex-1">
              <span className="block text-body font-semibold text-ink">
                {textFor(option.label, i18n.language)}
              </span>
              <span className="block text-meta text-ink-muted">{detail}</span>
            </span>
            <span className="font-display text-heading font-bold text-ink">
              {formatMinor(option.unitAmountMinor, i18n.language)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
