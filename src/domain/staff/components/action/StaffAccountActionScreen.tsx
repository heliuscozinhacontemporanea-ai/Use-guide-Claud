import { CircleCheck, CloudOff, Link2Off, LogIn, MailCheck, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import { ScreenFallback } from '../../../../ui/lazy/DelayedFallback';
import { useStaffSession } from '../../context/StaffSessionContext';
import { useStaffAccountAction } from '../../hooks/useStaffAccountAction';
import type { StaffActionLink, StaffSignInIntent } from '../../types/staffSession';
import { parseStaffActionLink, type StaffActionMode } from '../../utils/staffActionLink';
import { StaffActionNotice } from './StaffActionNotice';
import { StaffNewPasswordPage } from './StaffNewPasswordPage';

type Navigation = {
  /** A tela da fase da sessão: entrada, primeiro acesso ou o console. */
  onOpenConsole: () => void;
  onSignIn: (intent: StaffSignInIntent) => void;
};

function ActionFlow({
  mode,
  link,
  onRetry,
  onOpenConsole,
  onSignIn,
}: Navigation & {
  mode: StaffActionMode | null;
  link: StaffActionLink | null;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const { state } = useStaffSession();
  const { view, showFailure, showSaved } = useStaffAccountAction(mode, link);

  switch (view.kind) {
    case 'checking':
      return <ScreenFallback className="mx-auto max-w-md px-4 pt-24" />;
    case 'emailConfirmed':
      return (
        <StaffActionNotice
          icon={MailCheck}
          tone="accent"
          heading={t('action.confirmed.heading')}
          body={
            <Trans
              i18nKey="action.confirmed.body"
              values={{ button: t('email.confirmed') }}
              components={{ b: <strong className="font-semibold text-ink" /> }}
            />
          }
          action={{ label: t('common.continue'), onClick: onOpenConsole }}
        />
      );
    case 'newPassword':
      return (
        <StaffNewPasswordPage
          email={view.email}
          link={view.link}
          onSaved={() => showSaved(view.email)}
          onLinkFailure={showFailure}
        />
      );
    case 'passwordSaved':
      return (
        <StaffActionNotice
          icon={CircleCheck}
          tone="accent"
          heading={t('action.saved.heading')}
          body={t('action.saved.body')}
          note={t('action.saved.note')}
          action={{
            label: t('signIn.submit'),
            icon: LogIn,
            onClick: () => onSignIn({ email: view.email }),
          }}
        />
      );
    case 'passwordLinkInvalid':
      return (
        <StaffActionNotice
          icon={Link2Off}
          tone="muted"
          heading={t('action.passwordInvalid.heading')}
          body={t('action.passwordInvalid.body')}
          action={{
            label: t('action.passwordInvalid.submit'),
            icon: Send,
            // O "Esqueci a senha" fica na entrada; com a conta aberta, a pessoa volta para a fase dela.
            onClick: () =>
              state.status === 'signedOut' ? onSignIn({ forgot: true }) : onOpenConsole(),
          }}
        />
      );
    case 'emailLinkInvalid':
      return (
        <StaffActionNotice
          icon={Link2Off}
          tone="muted"
          heading={t('action.emailInvalid.heading')}
          body={t('action.emailInvalid.body')}
          action={{ label: t('action.emailInvalid.submit'), onClick: onOpenConsole }}
        />
      );
    case 'retry': {
      const offline = view.code === 'NETWORK';
      return (
        <StaffActionNotice
          icon={CloudOff}
          tone="muted"
          heading={t(offline ? 'common.offline' : 'crash.title')}
          body={
            offline
              ? t('action.offline')
              : t(`errors.${view.code}`, { defaultValue: t('errors.INTERNAL_ERROR') })
          }
          action={{ label: t('common.retry'), onClick: onRetry }}
        />
      );
    }
  }
}

/**
 * Página de ação dos links de e-mail da equipe (`/conta/acao`, fase 0c, opção A): fora da casca e da
 * sessão, abre com ou sem login. Confirma o e-mail (CA1) ou pede a senha nova (CA2, CA2b); link vencido,
 * usado ou de outro locatário mostra a CA3 ou a CA3b.
 */
export function StaffAccountActionScreen({ onOpenConsole, onSignIn }: Navigation) {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const { mode, link } = useMemo(() => parseStaffActionLink(search), [search]);
  // "Tentar de novo" monta o fluxo outra vez, que usa o link de novo.
  const [attempt, setAttempt] = useState(0);
  const page = (
    <ActionFlow
      key={attempt}
      mode={mode}
      link={link}
      onRetry={() => setAttempt((count) => count + 1)}
      onOpenConsole={onOpenConsole}
      onSignIn={onSignIn}
    />
  );
  return (
    <PushStack
      entries={[{ key: 'action', navBar: false, bare: true, render: () => page }]}
      backLabel={t('settings.back')}
      onBack={() => undefined}
    />
  );
}
