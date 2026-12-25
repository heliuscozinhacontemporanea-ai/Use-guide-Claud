import { Minus, Plus } from 'lucide-react';
import { useId } from 'react';

// Em px: com a letra do sistema a 200% em 320 px, os botões continuam na tela (P17, V14).
const ROUND =
  'press grid place-items-center size-[44px] shrink-0 rounded-full border border-line text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none disabled:opacity-40 disabled:cursor-not-allowed';

/** Linha com rótulo, dica e − valor + (pessoas, veículos e horas da reserva). */
export function FleetStepper({
  label,
  hint,
  value,
  display,
  min,
  max,
  onChange,
  lessLabel,
  moreLabel,
}: {
  label: string;
  hint?: string;
  value: number;
  /** Valor como aparece entre os botões (ex.: "3 h"). */
  display?: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
  lessLabel: string;
  moreLabel: string;
}) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-wrap items-center justify-between gap-[12px] p-[12px] rounded-control bg-surface border border-line"
    >
      <div className="min-w-[min(6rem,100%)] flex-1 break-words">
        <p id={labelId} className="text-control font-semibold text-ink">
          {label}
        </p>
        {hint && <p className="text-meta text-ink-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          aria-label={lessLabel}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={ROUND}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <output
          aria-live="polite"
          className="min-w-[40px] text-center text-body font-semibold text-ink"
        >
          {display ?? value}
        </output>
        <button
          type="button"
          aria-label={moreLabel}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={ROUND}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
