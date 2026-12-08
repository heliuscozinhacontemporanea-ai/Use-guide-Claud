import { CloudOff, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  StaffAcceptInviteScreen,
  StaffBeforeStartScreen,
  StaffFirstAccessScreen,
  StaffSignInScreen,
  useStaffSession,
} from '../domain/staff';
import { cn } from '../shared/utils/cn';
import { ListLoading } from '../ui/components/ListState';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../ui/styles/controls';
import { ConsoleHome } from './ConsoleHome';
import { ConsoleNotice } from './layout/ConsoleNotice';

/** Endereços do console (D44). O convite traz o token depois do `#`, que não vai ao servidor. */
export const CONSOLE_PATHS = {
  home: '/',
  signIn: '/entrar',
  invite: '/convite',
  firstAccess: '/primeiro-acesso',
  before: '/antes-de-comecar',
} as const;

function FullScreenLoading() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ListLoading label={t('common.loading')} />
    </main>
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
 */
export function ConsoleRoutes() {
  const { state } = useStaffSession();
  const navigate = useNavigate();

  if (state.status === 'loading') return <FullScreenLoading />;

  if (state.status === 'signedOut') {
    return (
      <Routes>
        <Route path={CONSOLE_PATHS.signIn} element={<StaffSignInScreen />} />
        <Route path={CONSOLE_PATHS.invite} element={<StaffAcceptInviteScreen />} />
        <Route path="*" element={<Navigate to={CONSOLE_PATHS.signIn} replace />} />
      </Routes>
    );
  }

  if (state.status === 'firstAccess') {
    return (
      <Routes>
        <Route
          path={CONSOLE_PATHS.firstAccess}
          element={<StaffFirstAccessScreen account={state.account} />}
        />
        <Route path="*" element={<Navigate to={CONSOLE_PATHS.firstAccess} replace />} />
      </Routes>
    );
  }

  const { me, meError } = state;
  if (!me) return meError ? <MeError code={meError} /> : <FullScreenLoading />;

  const before = (
    <StaffBeforeStartScreen
      me={me}
      onOpenConsole={() => navigate(CONSOLE_PATHS.home, { replace: true })}
    />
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
      <Route path={CONSOLE_PATHS.home} element={<ConsoleHome me={me} />} />
      <Route path={CONSOLE_PATHS.before} element={before} />
      <Route path="*" element={<Navigate to={CONSOLE_PATHS.home} replace />} />
    </Routes>
  );
}
