import { ChevronDown } from 'lucide-react';
import {
  type ChangeEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { INPUT } from '../../../../ui/styles/controls';

interface Shown {
  text: string;
  empty: boolean;
}

/**
 * Lista de escolha nativa (papel e dono do grupo, EQ5b; quem passa a cuidar, EQ3b): muitas opções,
 * agrupadas por camada; o seletor do sistema funciona com teclado, leitor de tela e no celular. Fora de
 * formulário, recebe `value` e `onChange` no lugar de `registration`.
 */
export function StaffSelectField({
  id,
  label,
  registration,
  error,
  hint,
  children,
  className,
  onChange,
  ...select
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  registration?: UseFormRegisterReturn;
  /** Margens do bloco (rótulo, lista e mensagens). */
  className?: string;
  /** Chave de tradução da mensagem do esquema (AGENTS.md §12.5). */
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const [shown, setShown] = useState<Shown>({ text: '', empty: true });
  const registerRef = registration?.ref;
  const registerChange = registration?.onChange;

  // A lista fechada do sistema não quebra linha e cortaria "Responsável T. (você) · Responsável do
  // produto"; a escolha aparece por cima, em quantas linhas precisar (DESIGN.md P17).
  const sync = useCallback(() => {
    const element = selectRef.current;
    const text = element?.selectedOptions[0]?.text ?? '';
    const empty = !element || element.value === '';
    setShown((current) =>
      current.text === text && current.empty === empty ? current : { text, empty }
    );
  }, []);
  useLayoutEffect(sync);

  const attach = useCallback(
    (element: HTMLSelectElement | null) => {
      selectRef.current = element;
      registerRef?.(element);
    },
    [registerRef]
  );
  const change = (event: ChangeEvent<HTMLSelectElement>) => {
    void registerChange?.(event);
    onChange?.(event);
    sync();
  };

  return (
    <div className={cn('mt-4', className)}>
      <label htmlFor={id} className="mb-2 block text-meta font-semibold text-ink-muted">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          name={registration?.name}
          onBlur={registration?.onBlur}
          {...select}
          ref={attach}
          onChange={change}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            INPUT,
            'absolute inset-0 h-full appearance-none text-transparent [&_optgroup]:text-ink [&_option]:text-ink',
            error && 'border-danger'
          )}
        >
          {children}
        </select>
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none relative flex min-h-12 items-center border border-transparent py-2.5 pr-10 pl-3 text-body break-words',
            shown.empty ? 'text-ink-muted' : 'text-ink'
          )}
        >
          <span className="min-w-0">{shown.text}</span>
        </div>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
        />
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
    </div>
  );
}
