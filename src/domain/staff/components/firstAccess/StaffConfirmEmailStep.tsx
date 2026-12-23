import { CircleExclamationPoint, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n/locale';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { refreshStaffAccountUseCase } from '../../application/usecases/refreshStaffAccountUseCase';
import { sendStaffEmailVerificationUseCase } from '../../application/usecases/sendStaffEmailVerificationUseCase';
import { useCountdown } from '../../hooks/useCountdown';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffEmail } from '../layout/StaffEmail';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { StaffStepCaption } from './StaffStepCaption';

/** Espera entre dois envios do link (CV3). */
const EMAIL_LINK_RESEND_MS = 60_000;

/** CV3 (decisão 2): o e-mail confirmado é exigido antes de cadastrar a segunda etapa. */
export function StaffConfirmEmailStep({
  workEmail,
  linkSentAt,
  onLinkSent,
}: {
  workEmail: string | null;
  linkSentAt: number | null;
  onLinkSent: () => void;
}) {
  const { t, i18n } = useTranslation();
  const remaining = useCountdown(linkSentAt ? linkSentAt + EMAIL_LINK_RESEND_MS : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code: string | null; textKey?: string } | null>(null);

  const checkConfirmed = async () => {
    setBusy(true);
    setError(null);
    try {
      const account = await refreshStaffAccountUseCase();
      // Confirmado, a conta passa para o passo 3 sozinha; senão, a tela diz o que fazer.
      if (!account?.emailVerified) setError({ code: null, textKey: 'email.notYet' });
    } catch (failure) {
      setError({ code: stableErrorCode(failure) });
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      await sendStaffEmailVerificationUseCase(normalizeLocale(i18n.language) ?? DEFAULT_LOCALE);
      onLinkSent();
      toast.success(t('email.sent'));
    } catch (failure) {
      setError({ code: stableErrorCode(failure) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConsoleScreen
      footer={
        <>
          <button
            type="button"
            onClick={() => void checkConfirmed()}
            disabled={busy}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('email.confirmed')}
          </button>
          <button
            type="button"
            onClick={() => void resend()}
            disabled={busy || remaining > 0}
            className={cn(BUTTON_SECONDARY, 'w-full min-h-12 text-body tabular-nums')}
          >
            {remaining > 0 ? t('email.resendIn', { count: remaining }) : t('email.resend')}
          </button>
        </>
      }
    >
      <StaffStepCaption step={2} />
      <div className="pt-7 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-control border border-line bg-surface text-ink">
          <MailCheck size={26} aria-hidden="true" />
        </span>
        <h2 className="mt-3.5 font-display text-heading font-bold tracking-tight text-ink">
          {t('email.heading')}
        </h2>
        <p className="mt-1.5 text-meta text-ink-muted break-words">
          <Trans
            i18nKey="email.intro"
            components={{ email: <StaffEmail email={workEmail ?? ''} /> }}
          />
        </p>
      </div>
      <div className="mt-5">
        <ConsoleNote icon={CircleExclamationPoint}>{t('email.note')}</ConsoleNote>
      </div>
      <ConsoleFormError code={error?.code ?? null} textKey={error?.textKey} />
    </ConsoleScreen>
  );
}
