import { TicketPercent } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PromoCodeState } from '../../../shared/hooks/usePromoCode';
import { cn } from '../../../shared/utils/cn';
import { formatMoneyDeduction } from '../../../shared/utils/money';
import { BUTTON_SECONDARY, FIELD_LABEL, INPUT } from '../../styles/controls';
import { StatusText } from '../StatusText';
import { TextButton } from '../TextButton';

const REASONS = [
  'PROMO_INVALID',
  'PROMO_NOT_STARTED',
  'PROMO_EXPIRED',
  'PROMO_EXHAUSTED',
  'PROMO_ALREADY_USED',
  'PROMO_NOT_FOR_CHOICE',
] as const;

const isReason = (code: string): code is (typeof REASONS)[number] =>
  (REASONS as readonly string[]).includes(code);

/** Cupom fechado numa linha; aberto, confere na hora e diz ali mesmo quanto tira ou por que não vale. */
export function PromoCodeField({
  promo,
  copy,
}: {
  promo: PromoCodeState;
  copy: 'tickets' | 'booking';
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const { applied, quote, error } = promo;

  if (applied && quote) {
    return (
      <div className="flex flex-wrap items-center gap-x-2.5 rounded-control border border-line bg-surface py-1.5 pl-3 pr-3.5">
        <TicketPercent size={20} aria-hidden="true" className="shrink-0 text-ink-muted" />
        <div className="min-w-0 grow basis-24">
          <p className="break-words text-body font-semibold text-ink">{applied.code}</p>
          {applied.percentage !== null && (
            <p className="text-meta text-ink-muted">
              {t(
                copy === 'tickets'
                  ? 'checkout.promo.percentTickets'
                  : 'checkout.promo.percentBooking',
                { percent: applied.percentage }
              )}
            </p>
          )}
        </div>
        <p
          aria-live="polite"
          className="ml-auto whitespace-nowrap text-control font-semibold text-success tabular-nums"
        >
          {formatMoneyDeduction(quote.discountMinor, i18n.language)}
        </p>
        <TextButton
          tone="accent"
          className="ml-0"
          aria-label={t('checkout.promo.removeLabel', { code: applied.code })}
          onClick={() => {
            promo.remove();
            setOpen(false);
          }}
        >
          {t('checkout.promo.remove')}
        </TextButton>
      </div>
    );
  }

  if (!open && !error) {
    return (
      <TextButton tone="accent" onClick={() => setOpen(true)}>
        <TicketPercent size={18} aria-hidden="true" />
        {t('checkout.promo.open')}
      </TextButton>
    );
  }

  const reason = error && isReason(error) ? t(`checkout.promo.errors.${error}`) : null;
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {t('checkout.promo.field')}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          // Abre por um toque em "Tenho um cupom": o próximo passo é digitar.
          autoFocus={open}
          value={promo.text}
          onChange={(event) => promo.setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void promo.apply();
          }}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(INPUT, 'min-h-12 w-auto min-w-0 grow basis-32')}
        />
        <button
          type="button"
          disabled={!promo.text || promo.checking}
          onClick={() => void promo.apply()}
          className={cn(BUTTON_SECONDARY, 'min-h-12 px-4')}
        >
          {t('checkout.promo.apply')}
        </button>
      </div>
      <div aria-live="polite" className="empty:hidden mt-1.5 px-1">
        {promo.checking && (
          <p className="text-meta text-ink-muted">{t('checkout.promo.checking')}</p>
        )}
        {error && (
          <p id={`${id}-error`}>
            <StatusText tone="danger">{reason ?? t('checkout.promo.failed')}</StatusText>
          </p>
        )}
      </div>
    </div>
  );
}
