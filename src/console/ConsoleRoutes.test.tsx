import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryStaffConsoleApi } from '../domain/staff/adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../domain/staff/adapters/inMemoryStaffSession';
import { consoleI18n, consoleI18nReady } from '../shared/i18n/consoleI18n';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
}));
vi.mock('../domain/staff/factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../domain/staff/adapters/inMemoryStaffSession'
);
const { InMemoryStaffConsoleApi: Api } = await import(
  '../domain/staff/adapters/inMemoryStaffConsoleApi'
);
const { StaffSessionProvider } = await import('../domain/staff');
const { ConsoleRoutes } = await import('./ConsoleRoutes');

function Where() {
  return <output aria-label="endereço">{useLocation().pathname}</output>;
}

function renderAt(path: string) {
  return render(
    <I18nextProvider i18n={consoleI18n}>
      <MemoryRouter initialEntries={[path]}>
        <StaffSessionProvider>
          <ConsoleRoutes />
          <Where />
        </StaffSessionProvider>
      </MemoryRouter>
    </I18nextProvider>
  );
}

const path = () => screen.getByRole('status', { name: 'endereço' }).textContent;

function completeFirstAccess() {
  Object.assign(fakes.api.me.onboardingDone, {
    confidentiality: true,
    lgpdTraining: true,
    declarations: true,
  });
  fakes.api.me.firstAccessComplete = true;
}

describe('Rotas do console por fase da sessão (D44)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
  });

  afterEach(() => {
    window.history.replaceState(null, '');
  });

  it('fora, qualquer endereço leva à entrada', async () => {
    renderAt('/equipe/pessoas');
    expect(await screen.findByLabelText('E-mail de trabalho')).toBeInTheDocument();
    expect(path()).toBe('/entrar');
  });

  it('a página dos links de e-mail abre em qualquer fase e devolve à fase sem ficar no histórico', async () => {
    fakes.session.tenantId = 'equipe-test';
    fakes.session.actionCodes.set('oob-rota', 'lia@useguide.test');
    fakes.session.account = signedInStaffAccount({
      emailVerified: false,
      secondFactorEnrolled: false,
      signedInWithSecondFactor: false,
    });
    renderAt('/conta/acao?mode=verifyEmail&oobCode=oob-rota&tenantId=equipe-test');
    expect(await screen.findByRole('heading', { name: 'E-mail confirmado' })).toBeInTheDocument();
    expect(path()).toBe('/conta/acao');

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    // E-mail confirmado: o primeiro acesso segue no passo 3, o app autenticador.
    expect(await screen.findByText('Passo 3 de 3')).toBeInTheDocument();
    expect(path()).toBe('/primeiro-acesso');
  });

  it('senha nova salva: Entrar abre a entrada com o e-mail preenchido', async () => {
    fakes.session.tenantId = 'equipe-test';
    fakes.session.actionCodes.set('oob-senha-rota', 'lia@useguide.test');
    renderAt('/conta/acao?mode=resetPassword&oobCode=oob-senha-rota&tenantId=equipe-test');
    fireEvent.change(await screen.findByLabelText('Senha nova'), {
      target: { value: 'vento-norte-duna-42' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar' }));
    expect(await screen.findByLabelText('E-mail de trabalho')).toHaveValue('lia@useguide.test');
    expect(path()).toBe('/entrar');
  });

  it('fora, o convite abre a própria tela', async () => {
    renderAt('/convite');
    expect(await screen.findByText('Entrar na equipe')).toBeInTheDocument();
    expect(path()).toBe('/convite');
  });

  it('sem a segunda etapa, qualquer endereço leva ao primeiro acesso', async () => {
    fakes.session.account = signedInStaffAccount({
      hasPassword: false,
      emailVerified: false,
      secondFactorEnrolled: false,
      signedInWithSecondFactor: false,
    });
    renderAt('/');
    expect(await screen.findByText('Passo 1 de 3')).toBeInTheDocument();
    expect(path()).toBe('/primeiro-acesso');
  });

  it('dentro, com o primeiro acesso por fazer, só abre o Antes de começar', async () => {
    fakes.session.account = signedInStaffAccount();
    renderAt('/');
    expect(await screen.findByText('Antes de começar')).toBeInTheDocument();
    expect(path()).toBe('/antes-de-comecar');
  });

  it('com tudo feito, um endereço desconhecido leva ao início', async () => {
    fakes.session.account = signedInStaffAccount();
    completeFirstAccess();
    renderAt('/nao-existe');
    expect(await screen.findByText('Nada para você agora')).toBeInTheDocument();
    expect(path()).toBe('/');
  });

  it('com tudo feito, o Antes de começar continua aberto e "Continuar" leva ao início', async () => {
    fakes.session.account = signedInStaffAccount();
    completeFirstAccess();
    renderAt('/antes-de-comecar');
    await screen.findByText('Antes de começar');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    });
    expect(await screen.findByText('Nada para você agora')).toBeInTheDocument();
    expect(path()).toBe('/');
  });

  it('sem internet ao carregar a pessoa: "Sem internet" e "Tentar novamente" relê', async () => {
    fakes.session.account = signedInStaffAccount();
    fakes.api.failNext('getMe', 'NETWORK');
    renderAt('/');
    expect(await screen.findByText('Sem internet')).toBeInTheDocument();
    expect(
      screen.getByText('Sem internet. Confira a conexão e tente de novo.')
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    });
    expect(await screen.findByText('Antes de começar')).toBeInTheDocument();
  });

  it('outro erro ao carregar a pessoa: "Algo deu errado", com a mensagem geral para código sem texto', async () => {
    fakes.session.account = signedInStaffAccount();
    fakes.api.failNext('getMe', 'CODIGO_SEM_TEXTO');
    renderAt('/');
    expect(await screen.findByText('Algo deu errado')).toBeInTheDocument();
    expect(screen.getByText('Não foi possível concluir. Tente de novo.')).toBeInTheDocument();
  });

  it('do erro ao carregar a pessoa, "Sair do console" volta à entrada', async () => {
    fakes.session.account = signedInStaffAccount();
    fakes.api.failNext('getMe', 'NETWORK');
    renderAt('/');
    await screen.findByText('Sem internet');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sair do console' }));
    });
    await waitFor(() => expect(path()).toBe('/entrar'));
  });
});
