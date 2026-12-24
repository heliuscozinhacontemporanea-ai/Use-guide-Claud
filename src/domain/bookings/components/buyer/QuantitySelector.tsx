import { useTranslation } from 'react-i18next';
import type { PriceOption } from '../../types/bookings';
import { textFor } from '../../../../shared/utils/localizedText';
import { formatMinor } from '../../utils/money';
import { FleetStepper } from './FleetStepper';

interface QuantitySelectorProps {
  options: PriceOption[];
  /** Limite da reserva, já limitado às vagas livres do horário. */
  maxParticipants: number;
  value: Record<string, number>;
  onChange: (value: Record<string, number>) => void;
  /** Venda por grupo (D20): cada unidade é um grupo de até este número de pessoas. */
  groupMaxPeople?: number;
}

export function QuantitySelector({
  options,
  maxParticipants,
  value,
  onChange,
  groupMaxPeople,
}: QuantitySelectorProps) {
  const { t, i18n } = useTranslation();
  const total = Object.values(value).reduce((sum, quantity) => sum + quantity, 0);
  // Só para exibição: o backend recalcula o preço a partir da oferta (AGENTS.md §8.5).
  const totalMinor = options.reduce(
    (sum, option) => sum + (value[option.id] ?? 0) * option.unitAmountMinor,
    0
  );

  return (
    <fieldset className="min-w-0 space-y-2 break-words">
      <legend className="text-meta font-semibold text-ink-muted">
        {t(groupMaxPeople ? 'serviceProof.checkout.groupLegend' : 'bookings.buyer.quantityLegend')}
      </legend>
      {groupMaxPeople && (
        <p className="text-meta text-ink-muted">
          {t('serviceProof.checkout.groupNote', { max: groupMaxPeople })}
        </p>
      )}
      {options.map((option) => {
        const quantity = value[option.id] ?? 0;
        const label = textFor(option.label, i18n.language);
        const canIncrease =
          total < maxParticipants &&
          (option.maxQuantity === undefined || quantity < option.maxQuantity);
        return (
          <FleetStepper
            key={option.id}
            label={label}
            hint={formatMinor(option.unitAmountMinor, i18n.language)}
            value={quantity}
            min={0}
            max={canIncrease ? quantity + 1 : quantity}
            onChange={(next) => onChange({ ...value, [option.id]: next })}
            lessLabel={t('bookings.buyer.decrease', { label })}
            moreLabel={t('bookings.buyer.increase', { label })}
          />
        );
      })}
      {!groupMaxPeople && (
        <p className="text-meta text-ink-muted">
          {t('bookings.buyer.maxParticipants', { count: maxParticipants })}
        </p>
      )}
      <p className="flex flex-wrap justify-between gap-x-3 text-control font-bold text-ink">
        <span>{t('bookings.buyer.totalLabel')}</span>
        <span>{formatMinor(totalMinor, i18n.language)}</span>
      </p>
    </fieldset>
  );
}
