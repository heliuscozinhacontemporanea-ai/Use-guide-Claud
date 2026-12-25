import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { FilterPills } from '../../../../ui/components/FilterPills';
import { RadioCardGroup } from '../../../../ui/components/RadioCardGroup';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { BUTTON_PRIMARY, INPUT } from '../../../../ui/styles/controls';
import { replyCaseUseCase } from '../../application/usecases/replyCaseUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { type CaseReplyForm, caseReplySchema } from '../../schemas/caseworkSchemas';
import type { CaseDetail, CaseThread } from '../../types/casework';
import { deskPersonName, requesterRole } from '../../utils/caseText';

/**
 * Resposta no app (D54, tela 11): a pronta da causa encontrada já vem escrita, no idioma de quem pediu, e
 * a pessoa ajusta. Com devolução pedida, dá para falar também com quem recebeu, em conversa separada.
 */
export function CaseReplyPage({ supportCase }: { supportCase: CaseDetail }) {
  const { t } = useTranslation();
  const formId = useId();
  const finish = useFinishDecision(supportCase.id);
  const { readyReplies, receiver, requester } = supportCase;
  const [first] = readyReplies;
  const [thread, setThread] = useState<CaseThread>('requester');
  const [ready, setReady] = useState(first?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CaseReplyForm>({
    resolver: zodResolver(caseReplySchema),
    defaultValues: { text: first?.text ?? '', after: 'wait' },
  });
  const { errors, isSubmitting } = form.formState;
  const toReceiver = thread === 'receiver';
  const who = requesterRole(supportCase.topic, t);
  // A contestação termina com a decisão sobre o dinheiro, e não com uma resposta (D56).
  const canResolve = !toReceiver && !supportCase.dispute;

  const submit = form.handleSubmit(async ({ text, after }) => {
    setError(null);
    try {
      await finish(
        () =>
          replyCaseUseCase(supportCase.id, { text, thread, after: toReceiver ? 'wait' : after }),
        t('casework.reply.sent')
      );
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });

  const talkTo = (next: CaseThread) => {
    setThread(next);
    // As respostas prontas falam com quem pediu ajuda: não servem para quem recebeu o ingresso.
    const reply = readyReplies.find((item) => item.id === ready);
    form.reset({ ...form.getValues(), text: next === 'requester' ? (reply?.text ?? '') : '' });
  };

  return (
    <ConsoleScreen
      footer={
        <button
          type="submit"
          form={formId}
          disabled={isSubmitting}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t('casework.reply.submit')}
        </button>
      }
    >
      {receiver && supportCase.returnRequest && (
        <div className="mb-3">
          <SegmentedControl
            label={t('casework.reply.threadLabel')}
            options={[
              { value: 'requester', label: t('casework.reply.requester') },
              { value: 'receiver', label: t('casework.reply.receiver') },
            ]}
            value={thread}
            onChange={talkTo}
          />
        </div>
      )}
      <p className="text-meta text-ink-muted break-words">
        {t('casework.reply.to', { person: deskPersonName(toReceiver ? receiver : requester, t) })}
      </p>
      {!toReceiver && readyReplies.length > 1 && (
        <div className="-mx-4 mt-1.5 md:-mx-6">
          <FilterPills
            label={t('casework.reply.readyLabel')}
            options={readyReplies.map(({ id }) => ({
              value: id,
              label: t(`casework.ready.${id}`, { defaultValue: id }),
            }))}
            value={ready}
            onChange={(id) => {
              setReady(id);
              const reply = readyReplies.find((item) => item.id === id);
              form.setValue('text', reply?.text ?? '', { shouldValidate: Boolean(errors.text) });
            }}
          />
        </div>
      )}
      <form id={formId} noValidate onSubmit={submit} className="mt-2">
        <textarea
          rows={7}
          {...form.register('text')}
          aria-label={t('casework.reply.message')}
          placeholder={t('casework.reply.placeholder')}
          aria-invalid={Boolean(errors.text)}
          aria-describedby={errors.text ? `${formId}-error` : undefined}
          className={cn(INPUT, 'min-h-40 resize-y py-3 text-body', errors.text && 'border-danger')}
        />
        {errors.text?.message && (
          <p id={`${formId}-error`} role="alert" className="mt-1.5 px-1 text-caption text-danger">
            {t(errors.text.message)}
          </p>
        )}
        {canResolve && (
          <div className="mt-5">
            <Controller
              control={form.control}
              name="after"
              render={({ field }) => (
                <RadioCardGroup
                  name={`${formId}-after`}
                  legend={t('casework.reply.after')}
                  options={[
                    {
                      value: 'wait',
                      title: t('casework.reply.wait', { who }),
                      description: t('casework.reply.waitHint'),
                    },
                    {
                      value: 'resolve',
                      title: t('casework.reply.resolve'),
                      description: t('casework.reply.resolveHint'),
                    },
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        )}
        <ConsoleFormError code={error} />
      </form>
    </ConsoleScreen>
  );
}
