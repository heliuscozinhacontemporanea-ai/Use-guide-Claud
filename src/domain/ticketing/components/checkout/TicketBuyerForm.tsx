import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { FIELD_LABEL, INPUT } from '../../../../ui/styles/controls';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';

interface TicketBuyerFormProps {
  checkout: TicketCheckoutState;
}

function Field({
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  code = false,
}: {
  label: string;
  type?: 'text' | 'email';
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  /** Código digitado (cupom): aparece em maiúsculas, como foi divulgado (DESIGN.md P25). */
  code?: boolean;
}) {
  return (
    <label className="block">
      <span className={FIELD_LABEL}>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        className={cn(INPUT, 'min-h-12', code && 'uppercase')}
      />
    </label>
  );
}

/** Comprador, titulares de cada ingresso e cupom. */
export function TicketBuyerForm({ checkout }: TicketBuyerFormProps) {
  const { t } = useTranslation();
  const { buyer, selectedItems, totalQuantity, holders, setHolder } = checkout;
  return (
    <div className="space-y-4">
      <h3 className="text-body font-semibold text-ink">{t('ticketCheckout.buyer.title')}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          label={t('ticketCheckout.buyer.name')}
          value={buyer.name}
          onChange={buyer.setName}
          autoComplete="name"
        />
        <Field
          label={t('ticketCheckout.buyer.email')}
          type="email"
          value={buyer.email}
          onChange={buyer.setEmail}
          autoComplete="email"
        />
      </div>

      {totalQuantity > 1 && (
        <div className="space-y-3 pt-3 border-t border-line">
          <h3 className="text-body font-semibold text-ink">
            {t('ticketCheckout.holders.title', { count: totalQuantity })}
          </h3>
          {selectedItems.flatMap(({ ticketType, quantity }) =>
            Array.from({ length: quantity }, (_, index) => {
              const key = `${ticketType.id}_${index}`;
              const holder = holders[key] || {
                name: index === 0 ? buyer.name : '',
                email: index === 0 ? buyer.email : '',
              };
              return (
                <fieldset
                  key={key}
                  className="p-3 pt-1 rounded-control bg-surface border border-line"
                >
                  <legend className="px-1 text-meta font-semibold text-ink">
                    {t('ticketCheckout.holders.label', {
                      number: index + 1,
                      ticket: ticketType.name,
                    })}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label={t('ticketCheckout.holders.name')}
                      value={holder.name}
                      onChange={(name) => setHolder(key, { ...holder, name })}
                    />
                    <Field
                      label={t('ticketCheckout.holders.email')}
                      type="email"
                      value={holder.email}
                      onChange={(email) => setHolder(key, { ...holder, email })}
                    />
                  </div>
                </fieldset>
              );
            })
          )}
        </div>
      )}

      {!checkout.isAllFree && (
        <Field
          label={t('ticketCheckout.promoCode')}
          value={checkout.promoCode}
          onChange={checkout.setPromoCode}
          code
        />
      )}
    </div>
  );
}
