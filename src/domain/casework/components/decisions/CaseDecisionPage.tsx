import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, Suspense, useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { type Choice, ChoiceChips } from '../../../../ui/console/ChoiceChips';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { NoteField } from '../../../../ui/console/NoteField';
import { BUTTON_DANGER, BUTTON_PRIMARY } from '../../../../ui/styles/controls';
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
  const { t } = useTranslation();
  const formId = useId();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<DecisionValues | null>(null);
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

  const submit = form.handleSubmit(async ({ choices, note: text }) => {
    const values = { choices: choices as Record<string, string>, note: text };
    setError(null);
    try {
      await onSubmit(values);
    } catch (failure) {
      const code = stableErrorCode(failure);
      if (stepUp && code === 'STEP_UP_REQUIRED') setConfirming(values);
      else setError(code);
    }
  });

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
      {stepUp && (
        <Suspense fallback={null}>
          <stepUp.Sheet
            open={confirming !== null}
            title={t('casework.stepUp.heading')}
            description={stepUp.description}
            submitLabel={t('casework.stepUp.submit')}
            onOpenChange={(open) => !open && setConfirming(null)}
            onConfirmed={async () => {
              if (confirming) await onSubmit(confirming);
            }}
          />
        </Suspense>
      )}
    </ConsoleScreen>
  );
}
