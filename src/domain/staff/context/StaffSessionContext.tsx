import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { getConsoleMeUseCase } from '../application/usecases/getConsoleMeUseCase';
import { observeStaffAccountUseCase } from '../application/usecases/observeStaffAccountUseCase';
import { signOutStaffUseCase } from '../application/usecases/signOutStaffUseCase';
import type { ConsoleMe } from '../types/staffConsole';
import type { StaffAccount } from '../types/staffSession';
import { staffAccountStage } from '../utils/staffAccountStage';

/**
 * A sessão da equipe neste navegador. `notice` é a chave do aviso mostrado na entrada depois de sair
 * (ex.: app autenticador ativado, conta desligada).
 */
export type StaffSessionState =
  | { status: 'loading' }
  | { status: 'signedOut'; notice: string | null }
  | { status: 'firstAccess'; account: StaffAccount }
  | { status: 'signedIn'; account: StaffAccount; me: ConsoleMe | null; meError: string | null };

interface StaffSessionValue {
  state: StaffSessionState;
  /** Relê a própria pessoa depois de um passo do primeiro acesso ou de "Tentar novamente". */
  reloadMe: () => Promise<void>;
  /** Sai e, se houver, deixa o aviso para a tela de entrada. */
  signOut: (notice?: string) => Promise<void>;
  clearNotice: () => void;
}

const StaffSessionContext = createContext<StaffSessionValue | null>(null);

/** Sem a pessoa na equipe (desligada) ou com a sessão encerrada, a resposta é sair com o aviso. */
const SIGN_OUT_NOTICE: Record<string, string> = {
  FORBIDDEN: 'errors.ACCOUNT_DISABLED',
  NOT_FOUND: 'errors.ACCOUNT_DISABLED',
  ACCOUNT_DISABLED: 'errors.ACCOUNT_DISABLED',
  UNAUTHENTICATED: 'errors.UNAUTHENTICATED',
};

export function StaffSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StaffSessionState>({ status: 'loading' });
  const notice = useRef<string | null>(null);
  const loadingUid = useRef<string | null>(null);

  const signOut = useCallback(async (next?: string) => {
    notice.current = next ?? null;
    await signOutStaffUseCase();
  }, []);

  const loadMe = useCallback(
    async (uid: string) => {
      loadingUid.current = uid;
      try {
        const me = await getConsoleMeUseCase();
        if (loadingUid.current !== uid) return;
        setState((current) =>
          current.status === 'signedIn' && current.account.uid === uid
            ? { ...current, me, meError: null }
            : current
        );
      } catch (error) {
        if (loadingUid.current !== uid) return;
        const code = stableErrorCode(error);
        const exit = SIGN_OUT_NOTICE[code];
        if (exit) {
          await signOut(exit);
          return;
        }
        setState((current) =>
          current.status === 'signedIn' && current.account.uid === uid
            ? { ...current, meError: code }
            : current
        );
      }
    },
    [signOut]
  );

  useEffect(
    () =>
      observeStaffAccountUseCase((account) => {
        if (!account) {
          loadingUid.current = null;
          setState({ status: 'signedOut', notice: notice.current });
          return;
        }
        notice.current = null;
        const stage = staffAccountStage(account);
        if (stage === 'reenter') {
          void signOut('authenticator.signInAgain');
          return;
        }
        if (stage === 'firstAccess') {
          loadingUid.current = null;
          setState({ status: 'firstAccess', account });
          return;
        }
        // Token renovado da mesma pessoa: só troca a conta, sem buscar a pessoa de novo.
        if (loadingUid.current === account.uid) {
          setState((current) =>
            current.status === 'signedIn' && current.account.uid === account.uid
              ? { ...current, account }
              : current
          );
          return;
        }
        setState({ status: 'signedIn', account, me: null, meError: null });
        void loadMe(account.uid);
      }),
    [loadMe, signOut]
  );

  const reloadMe = useCallback(async () => {
    const uid = loadingUid.current;
    if (!uid) return;
    setState((current) =>
      current.status === 'signedIn' ? { ...current, meError: null } : current
    );
    await loadMe(uid);
  }, [loadMe]);

  const clearNotice = useCallback(() => {
    notice.current = null;
    setState((current) =>
      current.status === 'signedOut' && current.notice ? { ...current, notice: null } : current
    );
  }, []);

  const value = useMemo(
    () => ({ state, reloadMe, signOut, clearNotice }),
    [state, reloadMe, signOut, clearNotice]
  );
  return <StaffSessionContext.Provider value={value}>{children}</StaffSessionContext.Provider>;
}

export function useStaffSession(): StaffSessionValue {
  const value = useContext(StaffSessionContext);
  if (!value) throw new Error('useStaffSession fora do StaffSessionProvider');
  return value;
}
