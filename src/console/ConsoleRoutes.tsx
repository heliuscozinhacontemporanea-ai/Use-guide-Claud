import { CloudOff, LogOut } from 'lucide-react';
import { type ReactNode, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes, useMatch, useNavigate } from 'react-router-dom';
import { type StaffSignInIntent, StaffSignInScreen, useStaffSession } from '../domain/staff';
import { cn } from '../shared/utils/cn';
import { ListLoading } from '../ui/components/ListState';
import { ScreenFallback } from '../ui/lazy/DelayedFallback';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../ui/styles/controls';
import { CONSOLE_PATHS } from './consolePaths';
import { ConsoleNotice } from './layout/ConsoleNotice';
import {
  StaffAcceptInviteScreen,
  StaffAccountActionScreen,
  StaffBeforeStartScreen,
  StaffFirstAccessScreen,
} from './lazy/consoleScreens';
import { ConsoleShell } from './shell/ConsoleShell';

function FullScreenLoading() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ListLoading label={t('common.loading')} />
    </main>
  );
}

/** Tela baixada sob demanda (DESIGN.md P11): a espera só aparece se passar de ~150 ms. */
function Lazy({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ScreenFallback className="mx-auto max-w-md px-4 pt-24" />}>
      {children}
    </Suspense>
  );
}

/** A própria pessoa não carregou (sem internet, serviço fora): tentar de novo ou sair. */
function MeError({ code }: { code: string }) {
  const { t } = useTranslation();
  const { reloadMe, signOut } = useStaffSession();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ConsoleNotice
        icon={CloudOff}
        title={t(code === 'NETWORK' ? 'common.offline' : 'crash.title')}
        body={t(`errors.${code}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
      >
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void reloadMe()}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-12 text-base')}
          >
            {t('common.retry')}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className={cn(
              BUTTON_SECONDARY,
              'w-full min-h-12 text-body inline-flex items-center justify-center gap-2'
            )}
          >
            <LogOut size={18} aria-hidden="true" />
            {t('account.signOut')}
          </button>
        </div>
      </ConsoleNotice>
    </main>
  );
}

/**
 * Cada fase da sessão tem as suas telas; qualquer outro endereço leva à tela da fase (D44): fora, a
 * entrada; sem a segunda etapa, o primeiro acesso; sem o termo, a LGPD e as contas, o Antes de começar.
 * Dentro, a casca decide a ferramenta pelo endereço. A página dos links de e-mail vale em qualquer fase.
 */
export function ConsoleRoutes() {
  const { state } = useStaffSession();
  const navigate = useNavigate();
  const accountAction = useMatch(CONSOLE_PATHS.accountAction);

  // O link sai do histórico: voltar não usa de novo um código que só vale uma vez.
  if (accountAction) {
    return (
      <Lazy>
        <StaffAccountActionScreen
          onOpenConsole={() => navigate(CONSOLE_PATHS.home, { replace: true })}
          onSignIn={(intent: StaffSignInIntent) =>
            navigate(CONSOLE_PATHS.signIn, { replace: true, state: intent })
          }
        />
      </Lazy>
    );
  }

  if (state.status === 'loading') return <FullScreenLoading />;

  if (state.status === 'signedOut') {
    return (
      <Routes>
        <Route path={CONSOLE_PATHS.signIn} element={<StaffSignInScreen />} />
        <Route
          path={CONSOLE_PATHS.invite}
          element={
            <Lazy>
              <StaffAcceptInviteScreen />
            </Lazy>
          }
        />
        <Route path="*" element={<Navigate to={CONSOLE_PATHS.signIn} replace />} />
      </Routes>
    );
  }

  if (state.status === 'firstAccess') {
    return (
      <Routes>
        <Route
          path={CONSOLE_PATHS.firstAccess}
          element={
            <Lazy>
              <StaffFirstAccessScreen account={state.account} />
            </Lazy>
          }
        />
        <Route path="*" element={<Navigate to={CONSOLE_PATHS.firstAccess} replace />} />
      </Routes>
    );
  }

  const { me, meError } = state;
  if (!me) return meError ? <MeError code={meError} /> : <FullScreenLoading />;

  const before = (
    <Lazy>
      <StaffBeforeStartScreen
        me={me}
        onOpenConsole={() => navigate(CONSOLE_PATHS.home, { replace: true })}
      />
    </Lazy>
  );
  if (!me.firstAccessComplete) {
    return (
      <Routes>
        <Route path={CONSOLE_PATHS.before} element={before} />
        <Route path="*" element={<Navigate to={CONSOLE_PATHS.before} replace />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route path={CONSOLE_PATHS.before} element={before} />
      <Route path="*" element={<ConsoleShell me={me} />} />
    </Routes>
  );
}
