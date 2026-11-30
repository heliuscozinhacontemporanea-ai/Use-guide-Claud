import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Campo da busca em pílula (DESIGN.md P5, "campo de busca principal"), com o limpar à direita. */
export function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="w-full h-12 pl-4 pr-1 rounded-full bg-surface border border-line flex items-center gap-3 focus-within:border-accent-line">
      <Search size={20} aria-hidden="true" className="text-ink-muted shrink-0" />
      <input
        ref={input}
        type="search"
        // A busca abre para digitar (d23): a folha põe o foco aqui ao abrir.
        data-autofocus=""
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // "Buscar" do teclado: esconde o teclado para ver os resultados.
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        aria-label={t('search.fieldLabel')}
        placeholder={t('search.placeholder')}
        className="flex-1 min-w-0 h-full bg-transparent outline-none text-body text-ink placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
          aria-label={t('search.clear')}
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
