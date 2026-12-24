import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';

// Em px: com a letra do sistema a 200% em 320 px, os botões continuam na tela (P17, V14).
const STEP =
  'press flex size-[44px] shrink-0 items-center justify-center rounded-control border disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none';

/** − quantidade + de um lote. */
export function TicketStepper({
  name,
  quantity,
  atMaximum,
  onChange,
}: {
  name: string;
  quantity: number;
  atMaximum: boolean;
  onChange: (delta: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(-1)}
        disabled={quantity === 0}
        aria-label={t('ticketCheckout.decrease', { name })}
        className={cn(STEP, 'border-line bg-surface text-ink')}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <output
        className="min-w-[28px] text-center text-body font-semibold text-ink tabular-nums"
        aria-live="polite"
      >
        {quantity}
      </output>
      <button
        type="button"
        onClick={() => onChange(1)}
        disabled={atMaximum}
        aria-label={t('ticketCheckout.increase', { name })}
        className={cn(STEP, 'border-accent-line bg-accent-soft text-accent')}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
