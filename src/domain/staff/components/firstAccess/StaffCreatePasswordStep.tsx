import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n/locale';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { EmailText } from '../../../../ui/components/EmailText';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { createStaffPasswordUseCase } from '../../application/usecases/createStaffPasswordUseCase';
import { sendStaffEmailVerificationUseCase } from '../../application/usecases/sendStaffEmailVerificationUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import { type StaffPasswordForm, staffPasswordSchema } from '../../schemas/staffAccessSchemas';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffPasswordField } from '../fields/StaffPasswordField';
import { StaffPasswordRules } from '../fields/StaffPasswordRules';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { StaffStepCaption } from './StaffStepCaption';

const FORM_ID = 'staff-password-form';

/** CV2 (decisão 4): a senha da conta da equipe, com as regras conferidas enquanto a pessoa digita. */
export function StaffCreatePasswordStep({
  workEmail,
  onLinkSent,
}: {
  workEmail: string | null;
  onLinkSent: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { signOut } = useStaffSession();
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const schema = useMemo(() => staffPasswordSchema(workEmail), [workEmail]);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<StaffPasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  });
  const password = watch('password');

  const submit = handleSubmit(async ({ password: value }) => {
    setError(null);
    try {
      await createStaffPasswordUseCase(value);
    } catch (failure) {
      const code = stableErrorCode(failure);
      // Entrada pelo convite já vencida (o Firebase pede entrada recente para criar a senha).
      if (code === 'UNAUTHENTICATED') {
        await signOut('leave.bodyNoPassword');
        return;
      }
      setError(code);
      return;
    }
    try {
      await sendStaffEmailVerificationUseCase(normalizeLocale(i18n.language) ?? DEFAULT_LOCALE);
      onLinkSent();
    } catch {
      // O passo 2 oferece "Reenviar link" na hora.
    }
  }, clearError);

  return (
    <ConsoleScreen
      footer={
        <button
          type="submit"
          form={FORM_ID}
          disabled={isSubmitting}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t('password.submit')}
        </button>
      }
    >
      <StaffStepCaption step={1} />
      <h2 className="font-display text-heading font-bold tracking-tight text-ink">
        {t('password.heading')}
      </h2>
      <p className="mt-1.5 text-meta text-ink-muted break-words">
        <Trans
          i18nKey="password.forEmail"
          components={{ email: <EmailText email={workEmail ?? ''} /> }}
        />
      </p>
      <form id={FORM_ID} noValidate onSubmit={submit}>
        <StaffPasswordField
          id="staff-new-password"
          label={t('password.label')}
          registration={register('password')}
          error={errors.password?.message}
          autoComplete="new-password"
          initiallyVisible
        />
      </form>
      <StaffPasswordRules password={password} workEmail={workEmail} />
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
