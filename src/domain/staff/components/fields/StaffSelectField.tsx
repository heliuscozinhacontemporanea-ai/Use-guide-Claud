import { ChevronDown } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { INPUT } from '../../../../ui/styles/controls';

/**
 * Lista de escolha nativa (papel e dono do grupo, EQ5b): muitas opções, agrupadas por camada; o
 * seletor do sistema funciona com teclado, leitor de tela e no celular.
 */
export function StaffSelectField({
  id,
  label,
  registration,
  error,
  hint,
  children,
  ...select
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  /** Chave de tradução da mensagem do esquema (AGENTS.md §12.5). */
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-2 block text-meta font-semibold text-ink-muted">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          {...registration}
          {...select}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            INPUT,
            'min-h-12 appearance-none pr-10 text-body',
            error && 'border-danger'
          )}
        >
          {children}
        </select>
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
