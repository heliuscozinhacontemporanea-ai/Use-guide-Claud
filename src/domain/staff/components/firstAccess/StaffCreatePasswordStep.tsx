import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Circle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n/locale';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { createStaffPasswordUseCase } from '../../application/usecases/createStaffPasswordUseCase';
import { sendStaffEmailVerificationUseCase } from '../../application/usecases/sendStaffEmailVerificationUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import {
  isPasswordDifferentFromEmail,
  STAFF_PASSWORD_MIN,
  type StaffPasswordForm,
  staffPasswordSchema,
} from '../../schemas/staffAccessSchemas';
import { StaffFormError } from '../fields/StaffFormError';
import { StaffPasswordField } from '../fields/StaffPasswordField';
import { StaffPage } from '../layout/StaffPage';
import { StaffStepCaption } from './StaffStepCaption';

const FORM_ID = 'staff-password-form';

function Rule({ met, label }: { met: boolean; label: string }) {
  return (
    <li className="flex min-h-12 items-center gap-3 px-4 py-3">
      {met ? (
        <Check size={18} aria-hidden="true" className="shrink-0 text-success" />
      ) : (
        <Circle size={18} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      )}
      <span className={cn('text-body', met ? 'text-ink' : 'text-ink-muted')}>{label}</span>
    </li>
  );
}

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
    <StaffPage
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
        {t('password.forEmail', { email: workEmail ?? '' })}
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
      <ul className="mt-3 rounded-card border border-line bg-surface divide-y divide-line">
        <Rule met={password.length >= STAFF_PASSWORD_MIN} label={t('password.ruleLength')} />
        <Rule
          met={password.length > 0 && isPasswordDifferentFromEmail(password, workEmail)}
          label={t('password.ruleEmail')}
        />
      </ul>
      <StaffFormError code={error} />
    </StaffPage>
  );
}
