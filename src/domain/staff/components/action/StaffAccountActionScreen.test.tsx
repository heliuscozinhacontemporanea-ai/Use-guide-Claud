import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import type { InMemoryStaffSession } from '../../adapters/inMemoryStaffSession';
import type { StaffSignInIntent } from '../../types/staffSession';

const fakes = vi.hoisted(() => ({ session: null as unknown as InMemoryStaffSession }));
vi.mock('../../factory', () => ({ getStaffSession: () => fakes.session }));

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../../adapters/inMemoryStaffSession'
);
const { StaffSessionProvider, useStaffSession } = await import('../../context/StaffSessionContext');
const { StaffAccountActionScreen } = await import('./StaffAccountActionScreen');

const TENANT = 'equipe-test';
const EMAIL = 'responsavel@useguide.test';

function Status() {
  return <output>{useStaffSession().state.status}</output>;
}

function renderAction(query: string, { strict = false } = {}) {
  const onOpenConsole = vi.fn();
  const onSignIn = vi.fn<(intent: StaffSignInIntent) => void>();
  const tree = (
    <I18nextProvider i18n={consoleI18n}>
      <MemoryRouter initialEntries={[`/conta/acao?${query}`]}>
        <StaffSessionProvider>
          <StaffAccountActionScreen onOpenConsole={onOpenConsole} onSignIn={onSignIn} />
          <Status />
        </StaffSessionProvider>
      </MemoryRouter>
    </I18nextProvider>
  );
  render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  return { onOpenConsole, onSignIn };
}

const link = (mode: string, code: string, tenantId = TENANT) =>
  `mode=${mode}&oobCode=${code}&tenantId=${tenantId}&apiKey=k&lang=pt-BR`;

const typePassword = (value: string) =>
  fireEvent.change(screen.getByLabelText('Senha nova'), { target: { value } });

async function save() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));
  });
}

describe('Página de ação dos links da equipe (CA1 a CA3b)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
  });

  beforeEach(async () => {
    await consoleI18n.changeLanguage('pt-BR');
    fakes.session = new Session();
    fakes.session.tenantId = TENANT;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('confirmar o e-mail', () => {
    it('CA1: confirma uma vez só, mesmo com a tela montada duas vezes, e Continuar abre a fase', async () => {
      fakes.session.actionCodes.set('oob-email', EMAIL);
      fakes.session.account = signedInStaffAccount({
        emailVerified: false,
        secondFactorEnrolled: false,
        signedInWithSecondFactor: false,
      });
      const apply = vi.spyOn(fakes.session, 'applyEmailVerification');
      const { onOpenConsole } = renderAction(link('verifyEmail', 'oob-email'), { strict: true });

      expect(await screen.findByRole('heading', { name: 'E-mail confirmado' })).toBeInTheDocument();
      expect(screen.getByText('Já confirmei')).toBeInTheDocument();
      expect(screen.getByText(/aberto em outro aparelho/)).toBeInTheDocument();
      expect(apply).toHaveBeenCalledTimes(1);
      expect(fakes.session.account?.emailVerified).toBe(true);

      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      expect(onOpenConsole).toHaveBeenCalledTimes(1);
    });

    it('CA3b: link já usado ou vencido; Abrir o console leva à fase da sessão', async () => {
      const { onOpenConsole } = renderAction(link('verifyEmail', 'usado'));
      expect(
        await screen.findByText(/Ele já foi usado ou venceu\. Se o e-mail ainda não estiver/)
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Abrir o console' }));
      expect(onOpenConsole).toHaveBeenCalledTimes(1);
    });

    it('sem internet: aviso com Tentar de novo, que usa o link outra vez', async () => {
      // Código próprio: o pedido de confirmação fica guardado no módulo pelo código (vale uma vez).
      fakes.session.actionCodes.set('oob-email-2', EMAIL);
      fakes.session.failNext('applyEmailVerification', 'NETWORK');
      renderAction(link('verifyEmail', 'oob-email-2'));
      expect(await screen.findByRole('heading', { name: 'Sem internet' })).toBeInTheDocument();
      expect(screen.getByText(/O link continua valendo/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
      expect(await screen.findByRole('heading', { name: 'E-mail confirmado' })).toBeInTheDocument();
    });
  });

  describe('senha nova', () => {
    it('CA2 → CA2b: mostra o e-mail, confere as regras, salva, sai deste navegador e Entrar leva o e-mail', async () => {
      fakes.session.actionCodes.set('oob-senha', EMAIL);
      fakes.session.account = signedInStaffAccount({ email: EMAIL });
      const { onSignIn } = renderAction(link('resetPassword', 'oob-senha'));

      expect(
        await screen.findByRole('heading', { name: 'Crie uma senha nova' })
      ).toBeInTheDocument();
      expect(screen.getByText(EMAIL)).toBeInTheDocument();

      typePassword('curta');
      await save();
      expect(fakes.session.resetPasswords).toEqual([]);

      typePassword('vento-norte-duna-42');
      await save();
      expect(fakes.session.resetPasswords).toEqual(['vento-norte-duna-42']);
      expect(await screen.findByRole('heading', { name: 'Senha nova salva' })).toBeInTheDocument();
      expect(
        screen.getByText('Por segurança, a conta saiu dos outros aparelhos em que estava aberta.')
      ).toBeInTheDocument();
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedOut'));

      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
      expect(onSignIn).toHaveBeenCalledWith({ email: EMAIL });
    });

    it('senha fora da política do locatário: o erro aparece no formulário', async () => {
      fakes.session.actionCodes.set('oob-senha', EMAIL);
      fakes.session.failNext('confirmPasswordReset', 'WEAK_PASSWORD');
      renderAction(link('resetPassword', 'oob-senha'));
      await screen.findByLabelText('Senha nova');
      typePassword('vento-norte-duna-42');
      await save();
      expect(screen.getByRole('alert')).toHaveTextContent('A senha não segue as regras.');
    });

    it('link usado em outra aba antes de salvar: CA3', async () => {
      fakes.session.actionCodes.set('oob-senha', EMAIL);
      renderAction(link('resetPassword', 'oob-senha'));
      await screen.findByLabelText('Senha nova');
      fakes.session.actionCodes.clear();
      typePassword('vento-norte-duna-42');
      await save();
      expect(
        await screen.findByText(
          'Ele já foi usado ou passou de 1 hora. Peça outro na tela de entrada.'
        )
      ).toBeInTheDocument();
    });

    it('CA3: fora da conta, Pedir outro link abre o "Esqueci a senha" da entrada', async () => {
      const { onSignIn, onOpenConsole } = renderAction(link('resetPassword', 'vencido'));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedOut'));
      fireEvent.click(await screen.findByRole('button', { name: 'Pedir outro link' }));
      expect(onSignIn).toHaveBeenCalledWith({ forgot: true });
      expect(onOpenConsole).not.toHaveBeenCalled();
    });

    it('CA3: com a conta aberta, Pedir outro link volta para a fase dela', async () => {
      fakes.session.account = signedInStaffAccount();
      const { onSignIn, onOpenConsole } = renderAction(link('resetPassword', 'vencido'));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedIn'));
      fireEvent.click(await screen.findByRole('button', { name: 'Pedir outro link' }));
      expect(onOpenConsole).toHaveBeenCalledTimes(1);
      expect(onSignIn).not.toHaveBeenCalled();
    });
  });

  describe('links que não são da equipe', () => {
    it('locatário diferente, mesmo em link de senha: CA3b, sem conferir o código', async () => {
      fakes.session.actionCodes.set('oob-senha', EMAIL);
      renderAction(link('resetPassword', 'oob-senha', 'outro-locatario'));
      expect(await screen.findByRole('button', { name: 'Abrir o console' })).toBeInTheDocument();
      expect(fakes.session.actionCodes.has('oob-senha')).toBe(true);
    });

    it('sem modo ou sem código: CA3b', async () => {
      renderAction('mode=recoverEmail&oobCode=x');
      expect(await screen.findByRole('button', { name: 'Abrir o console' })).toBeInTheDocument();
    });
  });

  it('em francês, a CA2 usa os textos do console', async () => {
    await consoleI18n.changeLanguage('fr');
    fakes.session.actionCodes.set('oob-senha', EMAIL);
    renderAction(link('resetPassword', 'oob-senha'));
    expect(
      await screen.findByRole('heading', { name: 'Créez un nouveau mot de passe' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nouveau mot de passe')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeInTheDocument();
  });
});
