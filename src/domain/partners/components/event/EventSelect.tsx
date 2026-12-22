import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';
import { EVENT_INPUT } from './eventSectionProps';

interface EventSelectProps {
  value: string;
  onChange: (value: string) => void;
  /** Opções `<option>`. */
  children: ReactNode;
  /** Nada escolhido ainda: o texto aparece como dica, e não como valor. */
  empty?: boolean;
  required?: boolean;
  ariaLabel?: string;
}

/** Lista do editor de evento: a do aparelho, com a seta e as cores dos outros campos. */
export function EventSelect({
  value,
  onChange,
  children,
  empty = false,
  required = false,
  ariaLabel,
}: EventSelectProps) {
  return (
    <span className="relative block">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        className={cn(
          EVENT_INPUT,
          'appearance-none truncate pr-11 [&_option]:text-ink',
          empty && 'text-ink-muted'
        )}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-muted"
      />
    </span>
  );
}
