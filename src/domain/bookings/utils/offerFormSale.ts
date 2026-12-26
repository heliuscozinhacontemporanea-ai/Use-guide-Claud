import type { TFunction } from 'i18next';
import type { FeeSale } from '../../../shared/utils/platformFees';
import type { PartnerPrice } from '../../../ui/components/sales/PartnerNetList';
import type { OfferFormInput } from '../schemas/offerFormSchema';
import { HOURLY_PRICE_OPTION_ID } from './fleetSelection';
import { formatDuration } from './formatDuration';
import { parseReaisToMinor } from './money';

type NetUnit = 'entry' | 'person' | 'group' | 'vehicle';

/** O que cada venda da oferta conta: pessoa, grupo, veículo ou entrada. */
export function offerNetUnit(values: Pick<OfferFormInput, 'kind' | 'sellingUnit'>): NetUnit {
  if (values.kind === 'private_entry') return 'entry';
  if (values.kind === 'rental') return 'vehicle';
  if (values.sellingUnit !== 'group') return 'person';
  return values.kind === 'transfer' ? 'vehicle' : 'group';
}

export function offerFormFeeSale(values: Pick<OfferFormInput, 'kind' | 'serviceFeeMode'>): FeeSale {
  return {
    family: values.kind === 'private_entry' ? 'tickets' : 'services',
    mode: values.serviceFeeMode,
  };
}

/** Preços digitados no editor que já dão para calcular; por hora, vale o mínimo de horas. */
export function offerFormPrices(values: OfferFormInput, t: TFunction): PartnerPrice[] {
  const unit = offerNetUnit(values);
  const typed =
    values.kind === 'rental'
      ? [
          ...values.periods.map((period) => ({
            id: period.id,
            name: `${period.start} · ${formatDuration(Number(period.hours) * 60 + Number(period.mins))}`,
            amount: period.amount,
            times: 1,
          })),
          ...(values.hourlyEnabled
            ? [
                {
                  id: HOURLY_PRICE_OPTION_ID,
                  name: t('fleet.booking.hourlyLine', { count: Number(values.minHours) }),
                  amount: values.hourlyAmount,
                  times: Number(values.minHours) || 1,
                },
              ]
            : []),
        ]
      : values.kind === 'transfer' && unit === 'vehicle'
        ? [
            {
              id: 'vehicle',
              name: t('fleet.booking.perVehicleUnit'),
              amount: values.vehicleAmount,
              times: 1,
            },
          ]
        : values.priceOptions.map((option) => ({
            id: option.id,
            name: option.label || t('salesPolicy.net.price'),
            amount: option.amount,
            times: 1,
          }));
  return typed.flatMap(({ id, name, amount, times }) => {
    const minor = parseReaisToMinor(amount) ?? 0;
    return minor > 0 ? [{ id, name, priceMinor: minor * times }] : [];
  });
}
