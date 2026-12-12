import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryStaffConsoleApi } from '../adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../adapters/inMemoryStaffSession';
import {
  type StaffSessionState,
  StaffSessionProvider,
  useStaffSession,
} from './StaffSessionContext';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
}));
vi.mock('../factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../adapters/inMemoryStaffSession'
);
const { InMemoryStaffConsoleApi: Api } = await import('../adapters/inMemoryStaffConsoleApi');

let latest: ReturnType<typeof useStaffSession> | null = null;

function describeState(state: StaffSessionState): string {
  switch (state.status) {
    case 'signedOut':
      return `signedOut:${state.notice ?? '-'}`;
    case 'firstAccess':
      return 'firstAccess';
    case 'signedIn':
      return `signedIn:${state.me ? state.me.member.displayName : '-'}:${state.meError ?? '-'}`;
    default:
      return state.status;
  }
}

function Probe() {
  latest = useStaffSession();
  return <output>{describeState(latest.state)}</output>;
}

const renderSession = () =>
  render(
    <StaffSessionProvider>
      <Probe />
    </StaffSessionProvider>
  );
const shown = () => screen.getByRole('status').textContent;

describe('StaffSessionProvider', () => {
  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
    latest = null;
  });

  it('começa carregando e, sem conta, fica fora sem aviso', async () => {
    renderSession();
    expect(shown()).toBe('loading');
    await waitFor(() => expect(shown()).toBe('signedOut:-'));
  });

  it('conta com a segunda etapa no token: entra e busca a própria pessoa', async () => {
    fakes.session.account = signedInStaffAccount();
    const getMe = vi.spyOn(fakes.api, 'getMe');
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedIn:Lia S.:-'));
    expect(getMe).toHaveBeenCalledTimes(1);
  });

  it('token renovado da mesma pessoa não busca de novo', async () => {
    fakes.session.account = signedInStaffAccount();
    const getMe = vi.spyOn(fakes.api, 'getMe');
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedIn:Lia S.:-'));
    act(() => fakes.session.setAccount(signedInStaffAccount({ emailVerified: true })));
    expect(getMe).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('signedIn:Lia S.:-');
  });

  it('sem a segunda etapa cadastrada: primeiro acesso, sem chamar a API', async () => {
    fakes.session.account = signedInStaffAccount({
      secondFactorEnrolled: false,
      signedInWithSecondFactor: false,
    });
    const getMe = vi.spyOn(fakes.api, 'getMe');
    renderSession();
    await waitFor(() => expect(shown()).toBe('firstAccess'));
    expect(getMe).not.toHaveBeenCalled();
  });

  it('cadastrada mas fora do token: sai e pede para entrar de novo', async () => {
    fakes.session.account = signedInStaffAccount({ signedInWithSecondFactor: false });
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedOut:authenticator.signInAgain'));
  });

  it.each([
    ['FORBIDDEN', 'errors.ACCOUNT_DISABLED'],
    ['NOT_FOUND', 'errors.ACCOUNT_DISABLED'],
    ['ACCOUNT_DISABLED', 'errors.ACCOUNT_DISABLED'],
    ['UNAUTHENTICATED', 'errors.UNAUTHENTICATED'],
  ])('/me com %s: sai com o aviso %s', async (code, notice) => {
    fakes.session.account = signedInStaffAccount();
    fakes.api.failNext('getMe', code);
    renderSession();
    await waitFor(() => expect(shown()).toBe(`signedOut:${notice}`));
  });

  it('outro erro do /me fica na tela, e "tentar de novo" relê', async () => {
    fakes.session.account = signedInStaffAccount();
    fakes.api.failNext('getMe', 'NETWORK');
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedIn:-:NETWORK'));
    await act(() => latest?.reloadMe() ?? Promise.resolve());
    expect(shown()).toBe('signedIn:Lia S.:-');
  });

  it('sair com aviso mostra o aviso na entrada; clearNotice o tira', async () => {
    fakes.session.account = signedInStaffAccount();
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedIn:Lia S.:-'));
    await act(() => latest?.signOut('leave.bodyNoPassword') ?? Promise.resolve());
    expect(shown()).toBe('signedOut:leave.bodyNoPassword');
    act(() => latest?.clearNotice());
    expect(shown()).toBe('signedOut:-');
  });

  it('resposta do /me que chega depois de sair é descartada', async () => {
    fakes.session.account = signedInStaffAccount();
    let release: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const getMe = fakes.api.getMe.bind(fakes.api);
    vi.spyOn(fakes.api, 'getMe').mockImplementation(async () => {
      await pending;
      return getMe();
    });
    renderSession();
    await waitFor(() => expect(shown()).toBe('signedIn:-:-'));
    await act(() => fakes.session.signOut());
    expect(shown()).toBe('signedOut:-');
    await act(async () => release?.());
    expect(shown()).toBe('signedOut:-');
  });
});
