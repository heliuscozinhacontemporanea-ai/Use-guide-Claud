import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '../../../ui/components/SegmentedControl';
import { FADE } from '../../../ui/motion/tokens';
import type { LoginChoice, LoginModalTab } from '../../../shared/stores/useUIStore';
import { usePendingSignInCode } from '../hooks/usePendingSignInCode';
import type { AccountEntryActions } from '../types/auth';
import { getAuthErrorMessage } from './authErrorMapper';
import { EntryForm } from './EntryForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';
import { LoginChoiceCard } from './LoginChoiceCard';
import { RegisterForm } from './RegisterForm';
import { SignInCodeForm } from './SignInCodeForm';

/** `code` só existe com um código pedido. */
export type AuthView = LoginModalTab | 'code';

const WITH_TABS: readonly AuthView[] = ['login', 'register'];

/**
 * Entrar com Google ou código (D56), com senha, criar conta e recuperar a senha (D33). A troca entre as
 * telas só esmaece.
 */
export function AuthForms({
  actions,
  initialView = 'entry',
  choice = null,
  onSuccess,
  onViewChange,
  onOpenTerms,
  note,
}: {
  /** Entrar e criar conta com o perfil junto, montado pelo domínio `user` (B77). */
  actions: AccountEntryActions;
  initialView?: LoginModalTab;
  /** O que a pessoa escolheu e vai pagar depois de entrar. */
  choice?: LoginChoice | null;
  onSuccess: () => void;
  onViewChange?: (view: AuthView) => void;
  /** Abre "Termos e políticas" sem sair do cadastro (D35 1b). */
  onOpenTerms: () => void;
  /** Linha no alto, de onde a pessoa veio (convite do parceiro, "Sou o dono"), D35. */
  note?: ReactNode;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { login, signUp, loginWithGoogle, forgotPassword, requestCode, enterWithCode } = actions;
  const { pending, sent, forget } = usePendingSignInCode(choice);
  const [view, setView] = useState<AuthView>(
    initialView === 'entry' && pending ? 'code' : initialView
  );
  const [passedEmail, setPassedEmail] = useState(pending?.email ?? '');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const show = (next: AuthView, email?: string) => {
    if (email) setPassedEmail(email);
    setApiError(null);
    setView(next);
    onViewChange?.(next);
  };

  const run = async (action: () => Promise<unknown>, done: () => void) => {
    setIsLoading(true);
    setApiError(null);
    try {
      await action();
      done();
    } catch (err: unknown) {
      setApiError(getAuthErrorMessage(err) || null);
    } finally {
      setIsLoading(false);
    }
  };

  const askCode = async (email: string) => sent(await requestCode(email));

  return (
    <>
      {note && view !== 'forgot' && view !== 'code' ? <div className="mt-2">{note}</div> : null}
      {choice && view === 'entry' ? (
        <div className="mt-2">
          <LoginChoiceCard choice={choice} />
        </div>
      ) : null}
      {(view === 'login' || view === 'register') && (
        <div className="mt-3 mb-5">
          <SegmentedControl<'login' | 'register'>
            label={t('auth.tabs.label')}
            value={view}
            onChange={(next) => show(next)}
            options={[
              { value: 'login', label: t('auth.tabs.login') },
              { value: 'register', label: t('auth.tabs.register') },
            ]}
          />
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduced ? { duration: 0 } : FADE}
          className={WITH_TABS.includes(view) ? undefined : 'mt-4'}
        >
          {view === 'entry' && (
            <EntryForm
              initialEmail={passedEmail}
              apiError={apiError}
              isLoading={isLoading}
              onGoogle={() => void run(loginWithGoogle, onSuccess)}
              onRequestCode={(email) => {
                setPassedEmail(email);
                void run(
                  () => askCode(email),
                  () => show('code')
                );
              }}
              onUsePassword={(email) => show('login', email)}
              onOpenTerms={onOpenTerms}
            />
          )}
          {view === 'code' && pending && (
            <SignInCodeForm
              request={pending}
              sentAt={pending.sentAt}
              confirm={(code) => enterWithCode(pending, code)}
              resend={() => askCode(pending.email)}
              onDone={() => {
                forget();
                onSuccess();
              }}
              onChangeEmail={() => {
                forget();
                show('entry');
              }}
            />
          )}
          {view === 'login' && (
            <LoginForm
              onSuccess={onSuccess}
              onSwitchToRegister={(email) => show('register', email)}
              onSwitchToForgotPassword={(email) => show('forgot', email)}
              onSwitchToCode={(email) => show('entry', email)}
              initialEmail={passedEmail}
              login={login}
              loginWithGoogle={loginWithGoogle}
              apiError={apiError}
              setApiError={setApiError}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              onOpenTerms={onOpenTerms}
            />
          )}
          {view === 'register' && (
            <RegisterForm
              onSuccess={onSuccess}
              onSwitchToLogin={(email) => show('login', email)}
              signUp={signUp}
              apiError={apiError}
              setApiError={setApiError}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              initialEmail={passedEmail}
              onOpenTerms={onOpenTerms}
            />
          )}
          {view === 'forgot' && (
            <ForgotPasswordForm
              onSwitchToLogin={() => show('login')}
              forgotPassword={forgotPassword}
              apiError={apiError}
              setApiError={setApiError}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              initialEmail={passedEmail}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
