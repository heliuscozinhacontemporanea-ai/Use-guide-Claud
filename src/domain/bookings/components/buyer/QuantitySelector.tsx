import { useTranslation } from 'react-i18next';
import { useBuyerPrice } from '../../../../shared/hooks/useBuyerPrice';
import { textFor } from '../../../../shared/utils/localizedText';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import type { FeeSale } from '../../../../shared/utils/platformFees';
import type { PriceOption } from '../../types/bookings';
import { FleetStepper } from './FleetStepper';

interface QuantitySelectorProps {
  options: PriceOption[];
  sale: FeeSale;
  /** Início do horário escolhido: longe demais, o Pix não vale. */
  startsAt: string;
  /** Limite da reserva, já limitado às vagas livres do horário. */
  maxParticipants: number;
  value: Record<string, number>;
  onChange: (value: Record<string, number>) => void;
  /** Venda por grupo (D20): cada unidade é um grupo de até este número de pessoas. */
  groupMaxPeople?: number;
}

/** Quantidade de uma opção, com o preço completo de uma unidade embaixo do nome. */
function OptionStepper({
  option,
  sale,
  startsAt,
  quantity,
  canIncrease,
  onChange,
}: {
  option: PriceOption;
  sale: FeeSale;
  startsAt: string;
  quantity: number;
  canIncrease: boolean;
  onChange: (quantity: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const { price } = useBuyerPrice({
    units: [{ priceMinor: option.unitAmountMinor, quantity: 1 }],
    sale,
    serviceStartsAt: startsAt,
  });
  const label = textFor(option.label, i18n.language);
  return (
    <FleetStepper
      label={label}
      hint={
        price
          ? t(`checkout.price.plain.${price.main.method}`, {
              amount: formatMoneyMinor(price.main.totalMinor, i18n.language),
            })
          : undefined
      }
      value={quantity}
      min={0}
      max={canIncrease ? quantity + 1 : quantity}
      onChange={onChange}
      lessLabel={t('bookings.buyer.decrease', { label })}
      moreLabel={t('bookings.buyer.increase', { label })}
    />
  );
}

export function QuantitySelector({
  options,
  sale,
  startsAt,
  maxParticipants,
  value,
  onChange,
  groupMaxPeople,
}: QuantitySelectorProps) {
  const { t } = useTranslation();
  const total = Object.values(value).reduce((sum, quantity) => sum + quantity, 0);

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
        return (
          <OptionStepper
            key={option.id}
            option={option}
            sale={sale}
            startsAt={startsAt}
            quantity={quantity}
            canIncrease={
              total < maxParticipants &&
              (option.maxQuantity === undefined || quantity < option.maxQuantity)
            }
            onChange={(next) => onChange({ ...value, [option.id]: next })}
          />
        );
      })}
      {!groupMaxPeople && (
        <p className="text-meta text-ink-muted">
          {t('bookings.buyer.maxParticipants', { count: maxParticipants })}
        </p>
      )}
    </fieldset>
  );
}
