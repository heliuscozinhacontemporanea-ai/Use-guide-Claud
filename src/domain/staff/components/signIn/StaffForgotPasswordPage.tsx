import { zodResolver } from '@hookform/resolvers/zod';
import { CircleExclamationPoint, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n/locale';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { sendStaffPasswordResetUseCase } from '../../application/usecases/sendStaffPasswordResetUseCase';
import {
  type StaffForgotPasswordForm as Form,
  staffForgotPasswordSchema,
} from '../../schemas/staffAccessSchemas';
import { ConsoleField } from '../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const FORM_ID = 'staff-forgot-form';

/** EN1b: a própria pessoa cria a senha nova pelo e-mail (§7.11); a resposta não diz se o e-mail existe. */
export function StaffForgotPasswordPage({ onDone }: { onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(staffForgotPasswordSchema) });

  const submit = handleSubmit(async ({ email }) => {
    setError(null);
    try {
      await sendStaffPasswordResetUseCase(email, normalizeLocale(i18n.language) ?? DEFAULT_LOCALE);
      toast.success(t('forgot.sent'));
      onDone();
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  }, clearError);

  return (
    <ConsoleScreen
      footer={
        <button
          type="submit"
          form={FORM_ID}
          disabled={isSubmitting}
          className={cn(
            BUTTON_PRIMARY,
            'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
          )}
        >
          <Send size={20} aria-hidden="true" />
          {t('forgot.submit')}
        </button>
      }
    >
      <h2 className="font-display text-heading font-bold tracking-tight text-ink">
        {t('forgot.heading')}
      </h2>
      <p className="mt-1.5 text-meta text-ink-muted">{t('forgot.intro')}</p>
      <form id={FORM_ID} noValidate onSubmit={submit}>
        <ConsoleField
          id="staff-forgot-email"
          type="email"
          label={t('signIn.email')}
          icon={Mail}
          registration={register('email')}
          error={errors.email?.message}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="email"
          enterKeyHint="send"
        />
      </form>
      <ConsoleFormError code={error} />
      <div className="mt-4">
        <ConsoleNote icon={CircleExclamationPoint}>{t('forgot.note')}</ConsoleNote>
      </div>
    </ConsoleScreen>
  );
}
