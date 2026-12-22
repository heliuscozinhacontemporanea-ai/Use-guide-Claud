import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { cn } from '../../shared/utils/cn';
import { FADE, SPRING } from '../motion/tokens';

export interface FilterPill<T extends string> {
  value: T;
  label: string;
  /** Com ícone, a pílula fora da escolha mostra só o ícone, e o nome fica para o leitor de tela. */
  icon?: LucideIcon;
}

/**
 * Pílulas de filtro (D37, D43): fileira que rola de lado; a escolhida fica invertida, com o nome. As
 * que têm ícone ficam só com o ícone, encostadas umas nas outras, e a escolhida se abre no lugar
 * (a ordem não muda). Toque de 44 px (P5 `rounded-full`).
 */
export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<FilterPill<T>>;
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const rowRef = useRef<HTMLDivElement>(null);

  // `value` muda a escolhida: ela pode ter ficado fora da fileira visível (francês em 320 px). Só a
  // fileira rola; `scrollIntoView` rolaria também a página e tiraria a rolagem guardada do lugar (P23).
  // biome-ignore lint/correctness/useExhaustiveDependencies: a rolagem acompanha a troca da escolhida.
  useEffect(() => {
    const row = rowRef.current;
    // Pela marcação, e não por `ref`: o Motion só lê a `ref` ao montar e guardava a primeira escolhida.
    const pill = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && pill) row.scrollLeft = scrollLeftToShow(row, pill);
  }, [value]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={label}
      className="relative flex overflow-x-auto no-scrollbar px-4 py-1"
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        const Icon = option.icon;
        const iconOnly = Boolean(Icon) && !selected;
        const previous = options[index - 1];
        // Só ícones seguidos se encostam, como no modelo; a escolhida e as de texto ficam com espaço.
        const leansOnPrevious = iconOnly && previous?.icon && previous.value !== value;
        return (
          <motion.button
            key={option.value}
            type="button"
            aria-pressed={selected}
            aria-label={iconOnly ? option.label : undefined}
            title={iconOnly ? option.label : undefined}
            onClick={() => onChange(option.value)}
            layout={!reduced}
            layoutDependency={value}
            transition={SPRING}
            style={{ borderRadius: 9999 }}
            className={cn(
              'press relative overflow-hidden shrink-0 inline-flex items-center justify-center gap-2 min-h-11 rounded-full border text-control font-semibold whitespace-nowrap ring-2 ring-app focus-visible:ring-teal-400/50 focus-visible:outline-none',
              index > 0 && (leansOnPrevious ? '-ml-2' : 'ml-2'),
              iconOnly ? 'w-13 px-0' : 'px-4',
              selected ? 'bg-ink border-ink text-app' : 'bg-surface-solid border-line text-ink'
            )}
          >
            {Icon && (
              <motion.span
                layout={reduced ? false : 'position'}
                layoutDependency={value}
                transition={SPRING}
                className="inline-flex"
              >
                <Icon size={20} aria-hidden="true" />
              </motion.span>
            )}
            <AnimatePresence initial={false} mode="popLayout">
              {iconOnly ? (
                <span key="hidden" className="sr-only">
                  {option.label}
                </span>
              ) : (
                <motion.span
                  key="label"
                  layout={reduced ? false : 'position'}
                  layoutDependency={value}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ ...SPRING, opacity: FADE }}
                >
                  {option.label}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Menor rolagem da fileira que deixa a pílula inteira à vista, com a margem da fileira (`px-4`). */
export function scrollLeftToShow(row: HTMLElement, pill: HTMLElement, margin = 16): number {
  const start = pill.offsetLeft - margin;
  const end = pill.offsetLeft + pill.offsetWidth + margin;
  if (start < row.scrollLeft) return Math.max(0, start);
  if (end > row.scrollLeft + row.clientWidth) return end - row.clientWidth;
  return row.scrollLeft;
}
