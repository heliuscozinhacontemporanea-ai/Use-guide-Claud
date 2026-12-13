import type { LucideIcon } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { INPUT } from '../../../../ui/styles/controls';

/** Campo do console: rótulo acima, ícone, erro abaixo traduzido pela chave (DESIGN.md §8). */
export function StaffField({
  id,
  label,
  icon: Icon,
  registration,
  error,
  hint,
  trailing,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  icon?: LucideIcon;
  registration: UseFormRegisterReturn;
  /** Chave de tradução da mensagem do esquema (AGENTS.md §12.5). */
  error?: string;
  /** Linha de apoio abaixo do campo, já traduzida. */
  hint?: string;
  /** Botão dentro do campo, à direita (ex.: mostrar a senha). */
  trailing?: ReactNode;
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
        {Icon && (
          <Icon
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
          />
        )}
        <input
          id={id}
          {...registration}
          {...input}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            INPUT,
            'min-h-12 text-body',
            Icon && 'pl-11',
            trailing && 'pr-12',
            error && 'border-danger focus-visible:ring-danger/40'
          )}
        />
        {trailing}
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
