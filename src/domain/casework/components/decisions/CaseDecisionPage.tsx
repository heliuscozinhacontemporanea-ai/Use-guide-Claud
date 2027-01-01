import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { cn } from '../../../../shared/utils/cn';
import { type Choice, ChoiceChips } from '../../../../ui/console/ChoiceChips';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { NoteField } from '../../../../ui/console/NoteField';
import { BUTTON_DANGER, BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { useStepUpAction } from '../../hooks/useStepUpAction';
import { type CaseDecisionForm, caseDecisionSchema } from '../../schemas/caseworkSchemas';
import type { CaseworkSession } from '../../types/caseworkSession';

export interface DecisionGroup {
  name: string;
  legend: string;
  options: ReadonlyArray<Choice<string>>;
  /** Já escolhida, quando só há uma ou uma é a habitual. */
  initial?: string;
  hint?: string;
}

export interface DecisionValues {
  /** Conferidas pelo esquema: uma opção de cada grupo. */
  choices: Record<string, string>;
  note: string;
}

/**
 * Decisão sobre um caso: o que acontece na hora, uma escolha de cada lista fechada e a nota (§7.10 A09).
 * Com `stepUp`, a decisão pede a senha e o código quando o servidor exigir, e segue sozinha depois.
 */
export function CaseDecisionPage({
  title,
  intro,
  groups = [],
  note = {},
  submitLabel,
  tone = 'primary',
  stepUp,
  children,
  onSubmit,
}: {
  title: string;
  intro: string;
  groups?: DecisionGroup[];
  note?: { required?: boolean; label?: string; placeholder?: string } | null;
  submitLabel: string;
  tone?: 'primary' | 'danger';
  stepUp?: { Sheet: CaseworkSession['StepUpSheet']; description: string };
  children?: ReactNode;
  onSubmit: (values: DecisionValues) => Promise<void>;
}) {
  const formId = useId();
  const { run, error, sheet } = useStepUpAction(stepUp);
  const form = useForm<CaseDecisionForm>({
    resolver: zodResolver(
      caseDecisionSchema(
        groups.map(({ name, options }) => ({ name, values: options.map((item) => item.value) })),
        note?.required ?? false
      )
    ),
    defaultValues: {
      choices: Object.fromEntries(groups.map(({ name, initial }) => [name, initial ?? null])),
      note: '',
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(({ choices, note: text }) =>
    run(() => onSubmit({ choices: choices as Record<string, string>, note: text }))
  );

  return (
    <ConsoleScreen
      footer={
        <button
          type="submit"
          form={formId}
          disabled={isSubmitting}
          className={cn(
            tone === 'danger' ? BUTTON_DANGER : BUTTON_PRIMARY,
            'w-full min-h-[52px] text-base'
          )}
        >
          {submitLabel}
        </button>
      }
    >
      <h2 className="font-display text-heading font-bold text-ink break-words">{title}</h2>
      <p className="mt-1.5 text-meta text-ink-muted break-words">{intro}</p>
      {children}
      <form id={formId} noValidate onSubmit={submit}>
        {groups.map((group) => (
          <Controller
            key={group.name}
            control={form.control}
            name={`choices.${group.name}`}
            render={({ field }) => (
              <ChoiceChips
                legend={group.legend}
                options={group.options}
                selected={field.value ? [field.value] : []}
                onToggle={field.onChange}
                error={errors.choices?.[group.name]?.message}
                hint={group.hint}
              />
            )}
          />
        ))}
        {note && (
          <NoteField
            registration={form.register('note')}
            error={errors.note?.message}
            label={note.label}
            placeholder={note.placeholder}
          />
        )}
        <ConsoleFormError code={error} />
      </form>
      {sheet}
    </ConsoleScreen>
  );
}
