import { zodResolver } from '@hookform/resolvers/zod';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_DANGER, BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { type StaffDecisionForm, staffDecisionSchema } from '../../schemas/staffTeamSchemas';
import type { StaffDecision } from '../../types/staffConsole';
import { ChoiceChips } from '../../../../ui/console/ChoiceChips';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { NoteField } from '../../../../ui/console/NoteField';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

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
 * (§7.10 A09). Página cheia, porque tem campo com teclado (DESIGN.md §8). `section` entra antes do
 * motivo (quem passa a cuidar dos grupos, D46), com a própria conferência em `beforeSubmit`.
 */
export function StaffDecisionPage<const R extends readonly [string, ...string[]]>({
  reasons,
  reasonGroup,
  submitLabel,
  tone = 'primary',
  intro,
  section,
  beforeSubmit,
  blocked = false,
  onSubmit,
}: {
  reasons: R;
  /** Grupo dos textos em `reasons.*` (ex.: `offboarding`). */
  reasonGroup: string;
  submitLabel: string;
  tone?: 'primary' | 'danger';
  intro: ReactNode;
  section?: ReactNode;
  /** Confere o que está fora do formulário; `false` não envia, e os erros dos dois aparecem juntos. */
  beforeSubmit?: () => boolean;
  /** Enquanto algo que a decisão precisa ainda carrega. */
  blocked?: boolean;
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

  const send = async (values: StaffDecisionForm) => {
    if (!values.reason) return;
    setError(null);
    try {
      const note = values.note.trim();
      await onSubmit({ reason: values.reason as R[number], ...(note ? { note } : {}) });
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const ready = beforeSubmit ? beforeSubmit() : true;
    return form.handleSubmit((values) => (ready ? send(values) : undefined))(event);
  };
  const sending = form.formState.isSubmitting;

  return (
    <ConsoleScreen
      footer={
        <button
          type="submit"
          form={formId}
          disabled={sending || blocked}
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
      {section}
      <form id={formId} noValidate onSubmit={submit}>
        <ChoiceChips
          legend={t('common.reason')}
          options={reasons.map((value) => ({
            value,
            label: t(`reasons.${reasonGroup}.${value}`),
          }))}
          selected={reason.field.value ? [reason.field.value] : []}
          onToggle={(value) => reason.field.onChange(value)}
          error={form.formState.errors.reason?.message}
        />
        <NoteField
          registration={form.register('note')}
          error={form.formState.errors.note?.message}
        />
        <ConsoleFormError code={error} />
      </form>
    </ConsoleScreen>
  );
}
