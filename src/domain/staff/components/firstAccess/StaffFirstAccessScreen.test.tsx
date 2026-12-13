import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { useUIStore } from '../../../../shared/stores/useUIStore';
import type { InMemoryStaffConsoleApi } from '../../adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../../adapters/inMemoryStaffSession';
import type { StaffAccount } from '../../types/staffSession';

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

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../../adapters/inMemoryStaffSession'
);
const { InMemoryStaffConsoleApi: Api } = await import('../../adapters/inMemoryStaffConsoleApi');
const { StaffSessionProvider, useStaffSession } = await import('../../context/StaffSessionContext');
const { StaffFirstAccessScreen } = await import('./StaffFirstAccessScreen');

/** A tela recebe a conta do estado da sessão, como no console (ConsoleRoutes). */
function FirstAccess() {
  const { state } = useStaffSession();
  if (state.status === 'firstAccess') return <StaffFirstAccessScreen account={state.account} />;
  return (
    <output>
      {state.status === 'signedOut' ? `signedOut:${state.notice ?? '-'}` : state.status}
    </output>
  );
}

const invited = (changes: Partial<StaffAccount> = {}) =>
  signedInStaffAccount({
    emailVerified: false,
    hasPassword: false,
    secondFactorEnrolled: false,
    signedInWithSecondFactor: false,
    ...changes,
  });

function renderFirstAccess(account: StaffAccount) {
  fakes.session.account = account;
  return render(
    <I18nextProvider i18n={consoleI18n}>
      <StaffSessionProvider>
        <FirstAccess />
      </StaffSessionProvider>
    </I18nextProvider>
  );
}

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

describe('Primeiro acesso (CV2, CV3, EN3)', () => {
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
    vi.useRealTimers();
    useUIStore.setState({ confirmDialog: null });
  });

  describe('passo 1: senha', () => {
    it('mostra as regras e, com a senha boa, cria a senha e manda o link no idioma ativo', async () => {
      const create = vi.spyOn(fakes.session, 'createPassword');
      renderFirstAccess(invited());
      expect(await screen.findByText('Passo 1 de 3')).toBeInTheDocument();
      expect(screen.getByText('Para lia@useguide.test')).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-boa-de-2026' } });
      await click('Criar senha');
      expect(create).toHaveBeenCalledWith('senha-boa-de-2026');
      expect(fakes.session.emailLocales).toEqual(['pt-BR']);
      expect(await screen.findByText('Passo 2 de 3')).toBeInTheDocument();
    });

    it('senha curta ou igual ao e-mail não vai ao servidor', async () => {
      const create = vi.spyOn(fakes.session, 'createPassword');
      renderFirstAccess(invited());
      const field = await screen.findByLabelText('Senha');
      fireEvent.change(field, { target: { value: 'lia@useguide.test' } });
      await click('Criar senha');
      expect(
        await screen.findByText(
          'A senha precisa de pelo menos 12 caracteres e ser diferente do e-mail.'
        )
      ).toBeInTheDocument();
      expect(create).not.toHaveBeenCalled();
    });

    it('entrada do convite vencida: sai com o aviso de convite novo', async () => {
      fakes.session.failNext('createPassword', 'UNAUTHENTICATED');
      renderFirstAccess(invited());
      fireEvent.change(await screen.findByLabelText('Senha'), {
        target: { value: 'senha-boa-de-2026' },
      });
      await click('Criar senha');
      expect(
        await screen.findByText('signedOut:leave.bodyNoPassword', {}, { timeout: 2000 })
      ).toBeInTheDocument();
    });
  });

  describe('passo 2: e-mail', () => {
    it('"Já confirmei" antes de confirmar avisa que ainda não chegou', async () => {
      renderFirstAccess(invited({ hasPassword: true }));
      expect(await screen.findByText('Passo 2 de 3')).toBeInTheDocument();
      await click('Já confirmei');
      expect(
        await screen.findByText(
          'O e-mail ainda não foi confirmado. Abra o link que enviamos e tente de novo.'
        )
      ).toBeInTheDocument();
    });

    it('confirmado, a conta passa sozinha para o passo 3', async () => {
      renderFirstAccess(invited({ hasPassword: true }));
      await screen.findByText('Passo 2 de 3');
      fakes.session.account = invited({ hasPassword: true, emailVerified: true });
      await click('Já confirmei');
      expect(await screen.findByText('Passo 3 de 3')).toBeInTheDocument();
    });

    it('reenviar espera 60 s e manda no idioma ativo', async () => {
      renderFirstAccess(invited({ hasPassword: true }));
      await screen.findByText('Passo 2 de 3');
      await click('Reenviar link');
      expect(fakes.session.emailLocales).toEqual(['pt-BR']);
      expect(fakes.toasts).toEqual(['Link enviado.']);
      const wait = screen.getByRole('button', { name: /Reenviar link · em \d+ s/ });
      expect(wait).toBeDisabled();
    });
  });

  describe('passo 3: segunda etapa', () => {
    it('app autenticador: QR, chave em grupos de 4 e ativar com o código', async () => {
      fakes.session.authenticatorSetup = {
        method: 'totp',
        qrCodeUrl: 'otpauth://totp/Use%20Guide:lia?secret=JBSWY3DPEHPK3PXP',
        secretKey: 'JBSWY3DPEHPK3PXP',
      };
      const finish = vi.spyOn(fakes.session, 'finishAuthenticator');
      renderFirstAccess(invited({ hasPassword: true, emailVerified: true }));
      expect(await screen.findByText('Configure o app autenticador')).toBeInTheDocument();
      expect(await screen.findByText('JBSW Y3DP EHPK 3PXP')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Código QR para o app autenticador' })).toBeVisible();
      fireEvent.change(screen.getByLabelText('Código que o app mostra'), {
        target: { value: '123456' },
      });
      await click('Ativar');
      expect(finish).toHaveBeenCalledWith('123456');
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('signedIn'));
    });

    it('SMS no emulador: celular primeiro, depois o código com o rótulo do SMS', async () => {
      const send = vi.spyOn(fakes.session, 'sendEnrollmentCode');
      renderFirstAccess(invited({ hasPassword: true, emailVerified: true }));
      expect(await screen.findByText('Cadastre o celular')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Ativar' })).not.toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Celular'), {
        target: { value: '+55 88 99999 0001' },
      });
      await click('Enviar código');
      expect(send).toHaveBeenCalledWith('+5588999990001');
      expect(fakes.toasts).toEqual(['Código enviado. Digite os 6 números.']);
      expect(screen.getByLabelText('Código por SMS')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ativar' })).toBeInTheDocument();
    });

    it('código vencido: mostra o erro e começa outro cadastro', async () => {
      fakes.session.authenticatorSetup = {
        method: 'totp',
        qrCodeUrl: 'otpauth://totp/x?secret=ABCD',
        secretKey: 'ABCD',
      };
      fakes.session.failNext('finishAuthenticator', 'CODE_EXPIRED');
      const start = vi.spyOn(fakes.session, 'startAuthenticator');
      renderFirstAccess(invited({ hasPassword: true, emailVerified: true }));
      fireEvent.change(await screen.findByLabelText('Código que o app mostra'), {
        target: { value: '123456' },
      });
      await click('Ativar');
      expect(await screen.findByText('O código venceu. Peça outro.')).toBeInTheDocument();
      expect(start).toHaveBeenCalledTimes(2);
    });

    it('falha ao começar mostra o erro com "Tentar de novo"', async () => {
      fakes.session.failNext('startAuthenticator', 'NETWORK');
      renderFirstAccess(invited({ hasPassword: true, emailVerified: true }));
      expect(
        await screen.findByText('Sem internet. Confira a conexão e tente de novo.')
      ).toBeInTheDocument();
    });
  });

  it('o < pede confirmação antes de sair; sem senha, avisa do convite novo', async () => {
    renderFirstAccess(invited());
    await screen.findByText('Passo 1 de 3');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    const dialog = useUIStore.getState().confirmDialog;
    expect(dialog?.title).toBe('Sair do console?');
    expect(dialog?.message).toBe(
      'Você ainda não criou a senha: para voltar, vai precisar de um convite novo.'
    );
    await act(async () => dialog?.onConfirm());
    expect(await screen.findByText('signedOut:-')).toBeInTheDocument();
  });

  it('cancelar a saída mantém a pessoa no passo', async () => {
    renderFirstAccess(invited({ hasPassword: true }));
    await screen.findByText('Passo 2 de 3');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    const dialog = useUIStore.getState().confirmDialog;
    expect(dialog?.message).toBe('Para continuar, entre de novo com o e-mail e a senha.');
    await act(async () => dialog?.onCancel());
    expect(screen.getByText('Passo 2 de 3')).toBeInTheDocument();
  });
});
