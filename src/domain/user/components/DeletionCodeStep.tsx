import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { StatusText } from '../../../ui/components/StatusText';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';
import {
  AuthErrorMessage,
  enterWithSignInCodeUseCase,
  getAuthErrorMessage,
  requestSignInCodeUseCase,
  SignInCodeForm,
  type SignInCodeRequest,
} from '../../auth';

/** Prova de identidade pelo código do e-mail: conferir abre de novo a sessão da mesma conta. */
export function DeletionCodeStep({
  email,
  confirmed,
  onConfirmed,
}: {
  email: string;
  confirmed: boolean;
  onConfirmed: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [sent, setSent] = useState<{ request: SignInCodeRequest; at: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    const request = await requestSignInCodeUseCase(email, i18n.language);
    setSent({ request, at: Date.now() });
  };
  const start = async () => {
    setSending(true);
    setError(null);
    try {
      await send();
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err) || 'auth.errors.generic');
    } finally {
      setSending(false);
    }
  };

  if (confirmed) {
    return (
      <p role="status">
        <StatusText tone="success">{t('account.delete.codeConfirmed')}</StatusText>
      </p>
    );
  }
  if (sent) {
    return (
      <SignInCodeForm
        request={sent.request}
        sentAt={sent.at}
        confirm={async (code) => (await enterWithSignInCodeUseCase(sent.request, code)).result}
        resend={send}
        onDone={onConfirmed}
      />
    );
  }
  return (
    <div className="space-y-3">
      <p className="break-words text-meta text-ink">
        <Trans
          i18nKey="account.delete.codeIntro"
          values={{ email }}
          components={{ strong: <strong className="font-semibold" /> }}
        />
      </p>
      <AuthErrorMessage message={error} />
      <button
        type="button"
        onClick={() => void start()}
        disabled={sending}
        className={`${BUTTON_SECONDARY} w-full min-h-12`}
      >
        {t('account.delete.sendCode')}
      </button>
    </div>
  );
}
