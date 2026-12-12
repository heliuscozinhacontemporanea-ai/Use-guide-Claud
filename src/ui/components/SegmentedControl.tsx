import { cn } from '../../shared/utils/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Abas em pílula (D17): a ativa fica invertida, sem cor de destaque. Nenhum rótulo é cortado nem tem
 * palavra partida (DESIGN.md P17): com espaço (20rem ou mais), cada aba fica com a largura do rótulo e
 * o que sobra é dividido; em espaço menor, ou com a letra grande (o `rem` cresce junto), as abas dividem
 * a largura por igual, quebram entre palavras e, se nem assim cabem, descem para outra fileira.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="@container">
      <div
        role="group"
        aria-label={label}
        className="flex flex-wrap p-1 rounded-full bg-ink/[0.06] @min-[20rem]:grid @min-[20rem]:grid-flow-col @min-[20rem]:auto-cols-auto"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'press flex-1 min-h-11 px-2 rounded-full text-sm font-semibold break-words transition-colors focus-visible:ring-2 focus-visible:ring-teal-400/50',
              value === option.value ? 'bg-ink text-app' : 'text-ink/70 hover:text-ink'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
