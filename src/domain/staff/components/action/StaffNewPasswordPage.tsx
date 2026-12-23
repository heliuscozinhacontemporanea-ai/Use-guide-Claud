import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { confirmStaffPasswordResetUseCase } from '../../application/usecases/confirmStaffPasswordResetUseCase';
import { type StaffPasswordForm, staffPasswordSchema } from '../../schemas/staffAccessSchemas';
import type { StaffActionLink } from '../../types/staffSession';
import {
  type StaffActionFailure,
  type StaffActionMode,
  staffActionFailure,
} from '../../utils/staffActionLink';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffPasswordField } from '../fields/StaffPasswordField';
import { StaffPasswordRules } from '../fields/StaffPasswordRules';
import { StaffConsoleMark } from '../layout/StaffConsoleMark';
import { StaffEmail } from '../layout/StaffEmail';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const FORM_ID = 'staff-new-password-form';
const MODE: StaffActionMode = 'resetPassword';

/** CA2: a senha nova pelo link do "Esqueci a senha" (EN1b), com o campo e as regras da CV2. */
export function StaffNewPasswordPage({
  email,
  link,
  onSaved,
  onLinkFailure,
}: {
  email: string;
  link: StaffActionLink;
  onSaved: () => void;
  onLinkFailure: (failure: Exclude<StaffActionFailure, 'retry'>) => void;
}) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const schema = useMemo(() => staffPasswordSchema(email), [email]);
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
      await confirmStaffPasswordResetUseCase(link, value);
    } catch (failure) {
      const code = stableErrorCode(failure);
      const next = staffActionFailure(MODE, code);
      if (next === 'retry') setError(code);
      else onLinkFailure(next);
      return;
    }
    onSaved();
  }, clearError);

  return (
    <ConsoleScreen
      navBar={false}
      footer={
        <button
          type="submit"
          form={FORM_ID}
          disabled={isSubmitting}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t('action.newPassword.submit')}
        </button>
      }
    >
      <StaffConsoleMark />
      <h1 className="mt-7 font-display text-heading font-bold tracking-tight text-ink break-words">
        {t('action.newPassword.heading')}
      </h1>
      <p className="mt-1.5 text-meta text-ink-muted break-words">
        <Trans
          i18nKey="action.newPassword.forEmail"
          components={{ email: <StaffEmail email={email} /> }}
        />
      </p>
      <form id={FORM_ID} noValidate onSubmit={submit}>
        {/* O gerenciador de senhas guarda a senha nova junto do e-mail certo. */}
        <input type="email" value={email} autoComplete="username" readOnly hidden />
        <StaffPasswordField
          id="staff-reset-password"
          label={t('action.newPassword.label')}
          registration={register('password')}
          error={errors.password?.message}
          autoComplete="new-password"
          initiallyVisible
        />
      </form>
      <StaffPasswordRules password={password} workEmail={email} />
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
