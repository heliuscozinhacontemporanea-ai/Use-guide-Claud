import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { FIELD_LABEL, INPUT } from '../../../../ui/styles/controls';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';

function NameField({
  label,
  value,
  placeholder,
  autoComplete,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  autoComplete?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={120}
        autoComplete={autoComplete}
        autoCapitalize="words"
        onChange={(event) => onChange(event.target.value)}
        className={cn(INPUT, 'min-h-12')}
      />
    </div>
  );
}

/** Quem compra, que fica com o primeiro ingresso, e o nome em cada um dos outros. */
export function TicketBuyerForm({ checkout }: { checkout: TicketCheckoutState }) {
  const { t } = useTranslation();
  const { buyer, selectedItems, holders, setHolder } = checkout;
  const seats = selectedItems.flatMap(({ ticketType, quantity }) =>
    Array.from({ length: quantity }, (_, index) => ({
      key: `${ticketType.id}_${index}`,
      lot: ticketType.name,
    }))
  );
  return (
    <div className="space-y-4">
      <NameField
        label={t('ticketCheckout.buyer.name')}
        value={buyer.name}
        onChange={buyer.setName}
        autoComplete="name"
      />
      {seats.slice(1).map(({ key, lot }, index) => (
        <NameField
          key={key}
          label={
            selectedItems.length > 1
              ? t('ticketCheckout.holderOfLot', { number: index + 2, lot })
              : t('ticketCheckout.holder', { number: index + 2 })
          }
          value={holders[key] ?? ''}
          // Em branco, o ingresso sai no nome de quem compra.
          placeholder={buyer.name}
          autoComplete="off"
          onChange={(name) => setHolder(key, name)}
        />
      ))}
    </div>
  );
}
