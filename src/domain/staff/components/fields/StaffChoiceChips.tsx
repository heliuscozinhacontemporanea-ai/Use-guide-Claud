import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';

export interface StaffChoice<T extends string> {
  value: T;
  label: string;
}

/**
 * Escolha em pílulas (EQ3b, EQ5b, EQ9b): rádios ou caixas de verdade por baixo, para o teclado e o
 * leitor de tela; a escolhida fica invertida, como as abas (D17). Sem escolha inicial: o motivo de uma
 * decisão é escolhido pela pessoa (§7.10 A09).
 */
export function StaffChoiceChips<T extends string>({
  legend,
  options,
  selected,
  onToggle,
  multiple = false,
  error,
  hint,
}: {
  legend: string;
  options: ReadonlyArray<StaffChoice<T>>;
  selected: readonly T[];
  onToggle: (value: T) => void;
  multiple?: boolean;
  /** Chave de tradução da mensagem do esquema (AGENTS.md §12.5). */
  error?: string;
  hint?: string;
}) {
  const { t } = useTranslation();
  const name = useId();
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <fieldset className="mt-4 min-w-0" aria-describedby={describedBy}>
      <legend className="mb-2 block text-meta font-semibold text-ink-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label key={option.value} className="relative min-w-0 cursor-pointer select-none">
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onToggle(option.value)}
                aria-invalid={Boolean(error) || undefined}
                className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-full focus-visible:outline-none"
              />
              <span
                className={cn(
                  'press flex min-h-11 items-center rounded-full border px-4 text-control font-semibold break-words peer-focus-visible:ring-2 peer-focus-visible:ring-teal-400/50',
                  checked
                    ? 'border-transparent bg-ink text-app'
                    : 'border-line bg-surface text-ink-muted',
                  error && !checked && 'border-danger'
                )}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 px-1 text-caption text-danger">
          {t(error)}
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 px-1 text-caption text-ink-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
