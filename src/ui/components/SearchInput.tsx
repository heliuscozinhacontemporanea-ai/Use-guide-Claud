import { Search, X } from 'lucide-react';
import { useRef } from 'react';

/** Campo de busca em pílula (DESIGN.md P5), com o limpar à direita. */
export function SearchInput({
  value,
  onChange,
  label,
  placeholder,
  clearLabel,
  maxLength,
  autoFocusOnOpen = false,
  describedBy,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  clearLabel: string;
  maxLength?: number;
  /** A folha põe o foco aqui ao abrir: quem abre a busca quer digitar (d23). */
  autoFocusOnOpen?: boolean;
  describedBy?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="w-full h-12 pl-4 pr-1 rounded-full bg-surface border border-line flex items-center gap-3 focus-within:border-accent-line">
      <Search size={20} aria-hidden="true" className="text-ink-muted shrink-0" />
      <input
        ref={input}
        type="search"
        data-autofocus={autoFocusOnOpen ? '' : undefined}
        enterKeyHint="search"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // "Buscar" do teclado: esconde o teclado para ver os resultados. Dentro de um formulário é o envio
          // que faz isso: sair do campo antes cancelaria o envio pelo Enter.
          if (event.key === 'Enter' && !event.currentTarget.form) event.currentTarget.blur();
        }}
        aria-label={label}
        aria-describedby={describedBy}
        placeholder={placeholder}
        className="flex-1 min-w-0 h-full bg-transparent outline-none text-body text-ink placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
          aria-label={clearLabel}
          className="press w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-ink-muted focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
        >
          <span className="w-7 h-7 rounded-full bg-ink/[0.06] flex items-center justify-center">
            <X size={16} aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
