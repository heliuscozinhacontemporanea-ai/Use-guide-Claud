import { useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { INPUT } from '../../../../ui/styles/controls';

/** Nota opcional de uma decisão: fica só na Auditoria (§7.10 A09), até 500 caracteres. */
export function StaffNoteField({
  registration,
  error,
  label,
}: {
  registration: UseFormRegisterReturn;
  error?: string;
  /** Rótulo visível; sem ele, o campo mostra só o texto de exemplo (EQ3b). */
  label?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="mt-4">
      <label
        htmlFor={id}
        className={label ? 'mb-2 block text-meta font-semibold text-ink-muted' : 'sr-only'}
      >
        {label ?? t('common.note')}
      </label>
      <textarea
        id={id}
        rows={3}
        {...registration}
        placeholder={t('common.notePlaceholder')}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(INPUT, 'min-h-24 resize-y py-3 text-body', error && 'border-danger')}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 px-1 text-caption text-danger">
          {t(error)}
        </p>
      )}
    </div>
  );
}
