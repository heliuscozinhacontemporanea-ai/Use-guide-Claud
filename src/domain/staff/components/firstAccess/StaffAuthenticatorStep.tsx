import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../shared/utils/cn';
import { ListError } from '../../../../ui/components/ListState';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { finishStaffAuthenticatorUseCase } from '../../application/usecases/finishStaffAuthenticatorUseCase';
import { refreshStaffAccountUseCase } from '../../application/usecases/refreshStaffAccountUseCase';
import { sendStaffEnrollmentCodeUseCase } from '../../application/usecases/sendStaffEnrollmentCodeUseCase';
import { startStaffAuthenticatorUseCase } from '../../application/usecases/startStaffAuthenticatorUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import {
  type StaffCodeForm,
  type StaffPhoneForm,
  staffCodeSchema,
  staffPhoneSchema,
} from '../../schemas/staffAccessSchemas';
import type { AuthenticatorSetup } from '../../types/staffSession';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { StaffField } from '../fields/StaffField';
import { StaffFormError } from '../fields/StaffFormError';
import { StaffPage } from '../layout/StaffPage';
import { StaffAuthenticatorQrCode } from './StaffAuthenticatorQrCode';
import { StaffStepCaption } from './StaffStepCaption';

const FORM_ID = 'staff-authenticator-form';

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP", como os apps mostram a chave. */
function groupKey(key: string): string {
  return key.match(/.{1,4}/g)?.join(' ') ?? key;
}

type SetupState =
  | { status: 'loading' }
  | { status: 'error'; code: string }
  | { status: 'ready'; setup: AuthenticatorSetup };

/**
 * EN3: app autenticador (TOTP) como passo 3 de 3. No emulador local, a segunda etapa é por SMS
 * (escolha da fase 0): o celular recebe o código, que aparece no terminal do emulador.
 */
export function StaffAuthenticatorStep() {
  const { t } = useTranslation();
  const { signOut } = useStaffSession();
  const [state, setState] = useState<SetupState>({ status: 'loading' });
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const [smsSent, setSmsSent] = useState(false);
  const codeForm = useForm<StaffCodeForm>({ resolver: zodResolver(staffCodeSchema) });
  const phoneForm = useForm<StaffPhoneForm>({ resolver: zodResolver(staffPhoneSchema) });

  const start = useCallback(async (active: () => boolean = () => true) => {
    setState({ status: 'loading' });
    try {
      const setup = await startStaffAuthenticatorUseCase();
      if (active()) setState({ status: 'ready', setup });
    } catch (failure) {
      if (active()) setState({ status: 'error', code: stableErrorCode(failure) });
    }
  }, []);

  useEffect(() => {
    let active = true;
    void start(() => active);
    return () => {
      active = false;
    };
  }, [start]);

  const failed = async (failure: unknown) => {
    const code = stableErrorCode(failure);
    // Sem entrada recente, o Firebase recusa o cadastro: entrar de novo com a senha resolve.
    if (code === 'UNAUTHENTICATED') {
      await signOut('errors.UNAUTHENTICATED');
      return;
    }
    // E-mail ainda não confirmado: reler a conta volta ao passo 2.
    if (code === 'EMAIL_NOT_VERIFIED') {
      await refreshStaffAccountUseCase().catch(() => null);
      return;
    }
    setError(code);
    if (code === 'CODE_EXPIRED') {
      codeForm.reset();
      setSmsSent(false);
      await start();
    }
  };

  const activate = codeForm.handleSubmit(async ({ code }) => {
    setError(null);
    try {
      await finishStaffAuthenticatorUseCase(code);
    } catch (failure) {
      await failed(failure);
    }
  }, clearError);

  const sendSms = phoneForm.handleSubmit(async ({ phone }) => {
    setError(null);
    try {
      await sendStaffEnrollmentCodeUseCase(phone);
      setSmsSent(true);
      toast.success(t('authenticator.smsSent'));
    } catch (failure) {
      await failed(failure);
    }
  }, clearError);

  const setup = state.status === 'ready' ? state.setup : null;
  const sms = setup?.method === 'sms';
  const canActivate = setup !== null && (!sms || smsSent);

  return (
    <StaffPage
      footer={
        canActivate ? (
          <button
            type="submit"
            form={FORM_ID}
            disabled={codeForm.formState.isSubmitting}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('authenticator.submit')}
          </button>
        ) : undefined
      }
    >
      <StaffStepCaption step={3} />
      <h2 className="font-display text-heading font-bold tracking-tight text-ink">
        {t(sms ? 'authenticator.smsHeading' : 'authenticator.heading')}
      </h2>
      <p className="mt-1.5 text-meta text-ink-muted">
        {t(sms ? 'authenticator.smsIntro' : 'authenticator.intro')}
      </p>

      {state.status === 'loading' && (
        <div aria-busy="true" className="mt-4">
          <Skeleton className="mx-auto h-[168px] w-[168px] rounded-card" />
          <span className="sr-only">{t('common.loading')}</span>
        </div>
      )}
      {state.status === 'error' && (
        <div className="mt-4">
          <ListError
            message={t(`errors.${state.code}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
            onRetry={() => void start()}
          />
        </div>
      )}

      {setup?.method === 'totp' && (
        <>
          <StaffAuthenticatorQrCode value={setup.qrCodeUrl} label={t('authenticator.qrLabel')} />
          <p className="text-center text-caption text-ink-muted break-words">
            <Trans
              i18nKey="authenticator.key"
              values={{ key: groupKey(setup.secretKey) }}
              components={{ b: <strong className="font-semibold text-ink select-all" /> }}
            />
          </p>
        </>
      )}

      {sms && (
        <form noValidate onSubmit={sendSms}>
          <StaffField
            id="staff-phone"
            type="tel"
            label={t('authenticator.phoneLabel')}
            icon={Smartphone}
            registration={phoneForm.register('phone')}
            error={phoneForm.formState.errors.phone?.message}
            hint={t('authenticator.phoneHint')}
            autoComplete="tel"
            inputMode="tel"
            enterKeyHint="send"
          />
          <button
            type="submit"
            disabled={phoneForm.formState.isSubmitting}
            className={cn(BUTTON_SECONDARY, 'mt-3 w-full min-h-12 text-body')}
          >
            {t('authenticator.send')}
          </button>
        </form>
      )}

      {canActivate && (
        <form id={FORM_ID} noValidate onSubmit={activate}>
          <StaffField
            id="staff-authenticator-code"
            label={t(sms ? 'code.smsHeading' : 'authenticator.codeLabel')}
            icon={KeyRound}
            placeholder={t('authenticator.codePlaceholder')}
            registration={codeForm.register('code')}
            error={codeForm.formState.errors.code?.message}
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            enterKeyHint="done"
          />
        </form>
      )}
      <StaffFormError code={error} />
    </StaffPage>
  );
}
