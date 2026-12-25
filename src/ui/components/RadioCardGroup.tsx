import { cn } from '../../shared/utils/cn';

export interface RadioCardOption<T extends string> {
  value: T;
  title: string;
  description?: string;
  /** Valor à direita (preço do plano); desce para baixo do texto quando falta espaço (P17). */
  aside?: string;
  asideHint?: string;
  disabled?: boolean;
}

interface RadioCardGroupProps<T extends string> {
  name: string;
  legend: string;
  hint?: string;
  options: RadioCardOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** Lista de opções em cartões com rádio nativo: teclado e leitor de tela funcionam sem código extra. */
export function RadioCardGroup<T extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
}: RadioCardGroupProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-meta font-semibold text-ink-muted">{legend}</legend>
      {hint && <p className="text-meta text-ink-muted">{hint}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                // Espaços em px: com a letra do sistema a 200% eles não tiram largura do texto (P17).
                'flex items-start gap-[12px] min-h-11 p-[12px] rounded-card border transition-colors',
                checked ? 'border-accent-line bg-accent-soft' : 'border-line bg-surface',
                option.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-400/50'
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="mt-0.5 size-[clamp(16px,1rem,24px)] accent-accent shrink-0"
              />
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="min-w-[min(8rem,100%)] flex-1 break-words hyphens-auto">
                  <span className="block text-control font-semibold text-ink">{option.title}</span>
                  {option.description && (
                    <span className="block text-meta text-ink-muted">{option.description}</span>
                  )}
                </span>
                {option.aside && (
                  <span className="ml-auto min-w-0 text-right">
                    <span className="block text-control font-bold text-accent break-words">
                      {option.aside}
                    </span>
                    {option.asideHint && (
                      <span className="block text-caption text-ink-muted break-words">
                        {option.asideHint}
                      </span>
                    )}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
