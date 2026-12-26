import { useTranslation } from 'react-i18next';
import { textFor } from '../../../../shared/utils/localizedText';
import { FullPrice } from '../../../../ui/components/purchases/FullPrice';
import { OfferDetails } from '../../../../ui/components/purchases/OfferDetails';
import type { PublicOffer } from '../../types/bookings';
import { HOURLY_PRICE_OPTION_ID } from '../../utils/fleetSelection';
import { formatDuration } from '../../utils/formatDuration';
import { offerSale } from '../../utils/offerSale';

/** "08:00" do cadastro no formato de hora do idioma ativo (a hora já é a do lugar). */
function placeClock(hhmm: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`2000-01-01T${hhmm}:00.000Z`));
}

/**
 * Cartão da oferta por veículo (protótipo F3b, tela 4): o veículo ou o tipo de translado, os preços
 * por período, por hora ou por veículo, e quantas pessoas, onde retira e se exige CNH.
 */
export function FleetOfferSummary({
  offer,
}: {
  offer: PublicOffer & { kind: 'rental' | 'transfer' };
}) {
  const { t, i18n } = useTranslation();
  const options = offer.pricing.priceOptions;
  const rental = offer.kind === 'rental';
  const tag = rental ? offer.vehicle : t('fleet.booking.privateTag');
  const custom = offer.fleet?.custom;
  const hourly = options.find((option) => option.id === HOURLY_PRICE_OPTION_ID);

  const prices = rental
    ? [
        ...(offer.fleet?.fixed ?? []).flatMap((period) => {
          const option = options.find((entry) => entry.id === period.id);
          return option
            ? [
                {
                  id: period.id,
                  label: t('fleet.booking.periodLine', {
                    time: placeClock(period.start, i18n.language),
                    duration: formatDuration(period.minutes),
                  }),
                  priceMinor: option.unitAmountMinor,
                },
              ]
            : [];
        }),
        // Por hora, o preço é o do mínimo de horas: é o menor valor que dá para pagar.
        ...(custom?.mode === 'hours' && hourly
          ? [
              {
                id: hourly.id,
                label: t('fleet.booking.hourlyLine', { count: custom.minHours }),
                priceMinor: hourly.unitAmountMinor * custom.minHours,
              },
            ]
          : []),
      ]
    : options.slice(0, 1).map(({ id, unitAmountMinor }) => ({
        id,
        label: t('fleet.booking.perVehicleUnit'),
        priceMinor: unitAmountMinor,
      }));

  const buyerAddress = offer.pickupMode === 'buyer_address';
  const details = [
    offer.groupMaxPeople === undefined
      ? null
      : t(rental ? 'fleet.booking.peopleUpTo' : 'fleet.booking.passengersUpTo', {
          count: offer.groupMaxPeople,
        }),
    rental
      ? t(buyerAddress ? 'fleet.booking.pickupDelivery' : 'fleet.booking.pickupStore')
      : t(buyerAddress ? 'fleet.booking.pickupAddress' : 'fleet.booking.pickupMeeting'),
    offer.requiresDriverLicense ? t('fleet.booking.needsLicense') : null,
  ].filter(Boolean);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {tag && (
          <span className="px-2 py-0.5 rounded-full bg-accent-soft text-caption font-semibold text-ink">
            {tag}
          </span>
        )}
        {offer.route && (
          <span className="text-control font-semibold text-ink">
            {t('fleet.booking.route', { from: offer.route.from, to: offer.route.to })}
          </span>
        )}
      </div>
      <p className="text-meta text-ink-muted">{details.join(' · ')}</p>
      <ul className="divide-y divide-line">
        {prices.map(({ id, label, priceMinor }) => (
          <li key={id} className="space-y-1 py-2.5 first:pt-0">
            <p className="text-body font-semibold text-ink">{label}</p>
            <FullPrice units={[{ priceMinor, quantity: 1 }]} sale={offerSale(offer)} />
          </li>
        ))}
      </ul>
      {offer.description && (
        <OfferDetails name={textFor(offer.title, i18n.language)} text={offer.description} />
      )}
    </div>
  );
}
