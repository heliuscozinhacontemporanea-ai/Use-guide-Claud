import { zodResolver } from '@hookform/resolvers/zod';
import { BriefcaseBusiness, Info, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { TextButton } from '../../../../ui/components/TextButton';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { signInStaffUseCase } from '../../application/usecases/signInStaffUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import { type StaffSignInForm as Form, staffSignInSchema } from '../../schemas/staffAccessSchemas';
import type { SecondFactorMethod } from '../../types/staffSession';
import { ConsoleField } from '../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffPasswordField } from '../fields/StaffPasswordField';
import { StaffBrandHeader } from '../layout/StaffBrandHeader';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { StaffSecondFactorSheet } from './StaffSecondFactorSheet';

/** EN1: só e-mail e senha da conta da equipe; a segunda etapa vem na folha (EN2). */
export function StaffSignInForm({
  defaultEmail,
  onForgot,
}: {
  /** E-mail já conhecido (senha nova salva, CA2b). */
  defaultEmail?: string;
  onForgot: () => void;
}) {
  const { t } = useTranslation();
  const { state, clearNotice } = useStaffSession();
  const notice = state.status === 'signedOut' ? state.notice : null;
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const [challenge, setChallenge] = useState<SecondFactorMethod | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(staffSignInSchema),
    defaultValues: defaultEmail ? { email: defaultEmail } : undefined,
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setError(null);
    clearNotice();
    try {
      const result = await signInStaffUseCase(email, password);
      if (result.status === 'secondFactor') setChallenge(result.method);
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  }, clearError);

  return (
    <ConsoleScreen navBar={false}>
      <StaffBrandHeader
        icon={BriefcaseBusiness}
        title={t('brand.product')}
        subtitle={t('brand.team')}
      />
      <form noValidate onSubmit={submit} className="mt-8">
        {notice && (
          <div className="mb-2">
            <ConsoleNote icon={Info} tone="info">
              {t(notice)}
            </ConsoleNote>
          </div>
        )}
        <ConsoleField
          id="staff-email"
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
          enterKeyHint="next"
        />
        <StaffPasswordField
          id="staff-password"
          label={t('signIn.password')}
          registration={register('password')}
          error={errors.password?.message}
          autoComplete="current-password"
        />
        <ConsoleFormError code={error} />
        <button
          type="submit"
          disabled={isSubmitting}
          className={cn(BUTTON_PRIMARY, 'mt-5 w-full min-h-[52px] text-base')}
        >
          {t('signIn.submit')}
        </button>
        <div className="mt-1.5 flex justify-center">
          <TextButton tone="accent" onClick={onForgot}>
            {t('signIn.forgot')}
          </TextButton>
        </div>
      </form>
      <div className="mt-2.5">
        <ConsoleNote icon={LockKeyhole} tone="info">
          {t('signIn.note')}
        </ConsoleNote>
      </div>
      <StaffSecondFactorSheet method={challenge} onClose={() => setChallenge(null)} />
    </ConsoleScreen>
  );
}
