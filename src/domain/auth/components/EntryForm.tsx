import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, RefreshCw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TextButton } from '../../../ui/components/TextButton';
import { TermsNotice } from '../../../ui/legal/TermsNotice';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';
import { type ForgotPasswordFormData, forgotPasswordSchema } from '../schemas/authSchema';
import { AuthErrorMessage } from './AuthErrorMessage';
import { AuthField } from './AuthField';
import { GoogleButton } from './GoogleButton';

/** Entrar sem senha (D56): Google ou um código no e-mail. Quem nunca entrou ganha a conta aqui. */
export function EntryForm({
  initialEmail,
  apiError,
  isLoading,
  onGoogle,
  onRequestCode,
  onUsePassword,
  onOpenTerms,
}: {
  initialEmail: string;
  apiError: string | null;
  isLoading: boolean;
  onGoogle: () => void;
  onRequestCode: (email: string) => void;
  onUsePassword: (email: string) => void;
  onOpenTerms: () => void;
}) {
  const { t } = useTranslation();
  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
    mode: 'onSubmit',
  });

  return (
    <form
      onSubmit={form.handleSubmit(({ email }) => onRequestCode(email))}
      className="flex flex-col gap-4"
      noValidate
    >
      <GoogleButton onClick={onGoogle} disabled={isLoading} />
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-meta text-ink-muted">{t('auth.entry.or')}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <AuthField
        id="entry-email"
        type="email"
        label={t('auth.email')}
        labelVisible
        placeholder={t('auth.registerEmailPlaceholder')}
        icon={Mail}
        autoComplete="email"
        registration={form.register('email')}
        error={form.formState.errors.email?.message}
      />
      <AuthErrorMessage message={apiError} />
      <button type="submit" disabled={isLoading} className={`${BUTTON_PRIMARY} w-full min-h-12`}>
        {isLoading ? (
          <RefreshCw size={20} className="mx-auto animate-spin" aria-hidden="true" />
        ) : (
          t('auth.entry.submit')
        )}
      </button>
      <div className="flex justify-center">
        <TextButton tone="accent" onClick={() => onUsePassword(form.getValues('email'))}>
          {t('auth.entry.withPassword')}
        </TextButton>
      </div>
      <TermsNotice action="continue" onOpenTerms={onOpenTerms} />
    </form>
  );
}
