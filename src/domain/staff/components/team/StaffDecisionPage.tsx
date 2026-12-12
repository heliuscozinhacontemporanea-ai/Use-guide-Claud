import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_DANGER, BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { type StaffDecisionForm, staffDecisionSchema } from '../../schemas/staffTeamSchemas';
import type { StaffDecision } from '../../types/staffConsole';
import { StaffChoiceChips } from '../fields/StaffChoiceChips';
import { StaffFormError } from '../fields/StaffFormError';
import { StaffNoteField } from '../fields/StaffNoteField';
import { StaffPage } from '../layout/StaffPage';

/** Pergunta da decisão: título e o que acontece na hora (EQ3b, EQ3c, cancelar convite). */
export function StaffDecisionIntro({ heading, body }: { heading: string; body?: string }) {
  return (
    <>
      <h2 className="font-display text-heading font-bold text-ink break-words">{heading}</h2>
      {body && <p className="mt-1.5 text-meta text-ink-muted break-words">{body}</p>}
    </>
  );
}

/**
 * Decisão de acesso com motivo da lista fechada e nota opcional, que fica só na Auditoria
 * (§7.10 A09). Página cheia, porque tem campo com teclado (DESIGN.md §8).
 */
export function StaffDecisionPage<const R extends readonly [string, ...string[]]>({
  reasons,
  reasonGroup,
  submitLabel,
  tone = 'primary',
  intro,
  onSubmit,
}: {
  reasons: R;
  /** Grupo dos textos em `reasons.*` (ex.: `offboarding`). */
  reasonGroup: string;
  submitLabel: string;
  tone?: 'primary' | 'danger';
  intro: ReactNode;
  onSubmit: (decision: StaffDecision<R[number]>) => Promise<void>;
}) {
  const { t } = useTranslation();
  const formId = useId();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<StaffDecisionForm>({
    resolver: zodResolver(staffDecisionSchema(reasons)),
    defaultValues: { reason: null, note: '' },
  });
  const reason = useController({ control: form.control, name: 'reason' });

  const submit = form.handleSubmit(async (values) => {
    if (!values.reason) return;
    setError(null);
    try {
      const note = values.note.trim();
      await onSubmit({ reason: values.reason as R[number], ...(note ? { note } : {}) });
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });
  const sending = form.formState.isSubmitting;

  return (
    <StaffPage
      footer={
        <button
          type="submit"
          form={formId}
          disabled={sending}
          className={cn(
            tone === 'danger' ? BUTTON_DANGER : BUTTON_PRIMARY,
            'w-full min-h-[52px] text-base'
          )}
        >
          {submitLabel}
        </button>
      }
    >
      {intro}
      <form id={formId} noValidate onSubmit={submit}>
        <StaffChoiceChips
          legend={t('common.reason')}
          options={reasons.map((value) => ({
            value,
            label: t(`reasons.${reasonGroup}.${value}`),
          }))}
          selected={reason.field.value ? [reason.field.value] : []}
          onToggle={(value) => reason.field.onChange(value)}
          error={form.formState.errors.reason?.message}
        />
        <StaffNoteField
          registration={form.register('note')}
          error={form.formState.errors.note?.message}
        />
        <StaffFormError code={error} />
      </form>
    </StaffPage>
  );
}
