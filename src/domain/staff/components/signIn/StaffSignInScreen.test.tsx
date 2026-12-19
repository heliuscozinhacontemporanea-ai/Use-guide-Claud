import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import type { InMemoryStaffConsoleApi } from '../../adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../../adapters/inMemoryStaffSession';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
  toasts: [] as string[],
}));
vi.mock('../../factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));
vi.mock('sonner', () => ({ toast: { success: (text: string) => fakes.toasts.push(text) } }));

const { InMemoryStaffSession: Session } = await import('../../adapters/inMemoryStaffSession');
const { InMemoryStaffConsoleApi: Api } = await import('../../adapters/inMemoryStaffConsoleApi');
const { StaffSessionProvider, useStaffSession } = await import('../../context/StaffSessionContext');
const { StaffSignInScreen } = await import('./StaffSignInScreen');
const { staffSignInPages } = await import('./staffSignInPages');

function Status() {
  return <output>{useStaffSession().state.status}</output>;
}

function renderSignIn(state: unknown = null) {
  return render(
    <I18nextProvider i18n={consoleI18n}>
      <MemoryRouter initialEntries={[{ pathname: '/entrar', state }]}>
        <StaffSessionProvider>
          <StaffSignInScreen />
          <Status />
        </StaffSessionProvider>
      </MemoryRouter>
    </I18nextProvider>
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function submitCredentials(password = 'senha-certa-123') {
  type('E-mail de trabalho', 'lia@useguide.test');
  type('Senha', password);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  });
}

describe('Entrada da equipe (EN1, EN2, EN1b)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
    fakes.toasts.length = 0;
  });

  afterEach(() => {
    window.history.replaceState(null, '');
    // A pilha do EN1b é do módulo: o que um teste abriu não pode aparecer no próximo.
    staffSignInPages.clear();
  });

  it('senha certa sem segunda etapa pendente: entra', async () => {
    renderSignIn();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedOut'));
    await submitCredentials();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedIn'));
  });

  it('senha errada mostra o erro; enviar de novo com o campo vazio troca pelo erro do campo', async () => {
    fakes.session.failNext('signIn', 'INVALID_CREDENTIALS');
    renderSignIn();
    await submitCredentials('errada');
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument();

    type('E-mail de trabalho', '');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    });
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    expect(screen.queryByText('E-mail ou senha incorretos.')).not.toBeInTheDocument();
  });

  it('com a segunda etapa, abre a folha do código e confirma ao completar os 6 números', async () => {
    fakes.session.signInResult = { status: 'secondFactor', method: 'sms' };
    const confirm = vi.spyOn(fakes.session, 'confirmSecondFactor');
    renderSignIn();
    await submitCredentials();
    expect(await screen.findByRole('dialog', { name: 'Código por SMS' })).toBeInTheDocument();
    fireEvent.paste(screen.getByLabelText('Número 1 de 6'), {
      clipboardData: { getData: () => '123456' },
    });
    await waitFor(() => expect(confirm).toHaveBeenCalledWith('123456'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedIn'));
  });

  it('código errado: mostra o erro e limpa as caixas', async () => {
    fakes.session.signInResult = { status: 'secondFactor', method: 'totp' };
    fakes.session.failNext('confirmSecondFactor', 'INVALID_CODE');
    renderSignIn();
    await submitCredentials();
    expect(
      await screen.findByRole('dialog', { name: 'Código do app autenticador' })
    ).toBeInTheDocument();
    fireEvent.paste(screen.getByLabelText('Número 1 de 6'), {
      clipboardData: { getData: () => '000000' },
    });
    expect(await screen.findByText('Código incorreto. Confira e tente de novo.')).toBeVisible();
    expect((screen.getByLabelText('Número 1 de 6') as HTMLInputElement).value).toBe('');
    const sheet = screen.getByRole('dialog', { name: 'Código do app autenticador' });
    expect(within(sheet).getByRole('button', { name: 'Entrar' })).toBeDisabled();
  });

  it('"Perdi o acesso ao app" explica o convite novo (EN2b)', async () => {
    fakes.session.signInResult = { status: 'secondFactor', method: 'totp' };
    renderSignIn();
    await submitCredentials();
    fireEvent.click(await screen.findByRole('button', { name: 'Perdi o acesso ao app' }));
    // Página dentro da folha do código (uma folha por vez, D33).
    expect(await screen.findByText('Perdeu o app autenticador?')).toBeInTheDocument();
    expect(screen.getByText('Esta conta é desligada')).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('"Esqueci a senha" manda o link no idioma ativo e volta com o aviso', async () => {
    const reset = vi.spyOn(fakes.session, 'sendPasswordReset');
    renderSignIn();
    fireEvent.click(screen.getByRole('button', { name: 'Esqueci a senha' }));
    const email = await screen.findAllByLabelText('E-mail de trabalho');
    fireEvent.change(email[email.length - 1] as HTMLElement, {
      target: { value: 'lia@useguide.test' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Enviar link' }));
    });
    expect(reset).toHaveBeenCalledWith('lia@useguide.test', 'pt-BR');
    expect(fakes.toasts).toEqual([
      'Pronto. Se o e-mail for de uma conta da equipe, o link chega em alguns minutos.',
    ]);
  });

  it('aviso deixado ao sair aparece na entrada', async () => {
    fakes.session.account = {
      uid: 'staff-lia',
      email: 'lia@useguide.test',
      emailVerified: true,
      hasPassword: true,
      secondFactorEnrolled: true,
      signedInWithSecondFactor: false,
    };
    renderSignIn();
    expect(
      await screen.findByText('App ativado. Entre de novo com a senha e o código para continuar.')
    ).toBeInTheDocument();
  });

  describe('vindo da página de ação', () => {
    it('senha nova salva (CA2b): o e-mail já vem preenchido', async () => {
      renderSignIn({ email: 'lia@useguide.test' });
      expect(await screen.findByLabelText('E-mail de trabalho')).toHaveValue('lia@useguide.test');
      expect(screen.getByLabelText('Senha')).toHaveValue('');
    });

    it('link de senha vencido (CA3): o "Esqueci a senha" abre uma vez só', async () => {
      renderSignIn({ forgot: true });
      expect(await screen.findByRole('button', { name: 'Enviar link' })).toBeInTheDocument();
      expect(window.history.state?.ugPages).toEqual(['staffSignIn#1']);
    });

    it('estado estranho no histórico é ignorado', async () => {
      renderSignIn({ email: 7, forgot: 'sim' });
      expect(await screen.findByLabelText('E-mail de trabalho')).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'Enviar link' })).not.toBeInTheDocument();
    });
  });
});
