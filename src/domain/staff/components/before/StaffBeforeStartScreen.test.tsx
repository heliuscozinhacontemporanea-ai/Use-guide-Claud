import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { useUIStore } from '../../../../shared/stores/useUIStore';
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

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../../adapters/inMemoryStaffSession'
);
const { InMemoryStaffConsoleApi: Api } = await import('../../adapters/inMemoryStaffConsoleApi');
const { staffConsoleMe } = await import('../../adapters/inMemoryStaffFixtures');
const { StaffSessionProvider, useStaffSession } = await import('../../context/StaffSessionContext');
const { StaffBeforeStartScreen } = await import('./StaffBeforeStartScreen');
const { staffBeforePages } = await import('./staffBeforePages');

const openConsole = vi.fn();

/** Como no console: a tela recebe a própria pessoa do estado da sessão. */
function BeforeStart() {
  const { state } = useStaffSession();
  if (state.status === 'signedIn' && state.me) {
    return <StaffBeforeStartScreen me={state.me} onOpenConsole={openConsole} />;
  }
  return <output>{state.status}</output>;
}

async function renderBefore() {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <StaffSessionProvider>
        <BeforeStart />
      </StaffSessionProvider>
    </I18nextProvider>
  );
  await screen.findByText('Antes de começar');
}

const click = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

describe('Antes de começar (EN4)', () => {
  beforeAll(async () => {
    // O jsdom não rola a tela; a LGPD leva o título da parte nova para o topo.
    Element.prototype.scrollIntoView = vi.fn();
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.session.account = signedInStaffAccount();
    fakes.api = new Api();
    fakes.toasts.length = 0;
    openConsole.mockClear();
  });

  afterEach(() => {
    staffBeforePages.clear();
    window.history.replaceState(null, '');
    useUIStore.setState({ confirmDialog: null });
  });

  it('mostra o papel, o grupo e o que falta, com o treinamento de cada papel', async () => {
    await renderBefore();
    expect(screen.getByText('Atendimento 1')).toBeInTheDocument();
    expect(screen.getByText(/Grupo Atendimento pt-BR/)).toBeInTheDocument();
    expect(screen.getAllByText('falta')).toHaveLength(4);
    expect(screen.getByRole('button', { name: /Treinamento: Atendimento 1/ })).toBeInTheDocument();
  });

  it('o Responsável vê só o papel, sem grupo nem treinamento', async () => {
    fakes.api.me = staffConsoleMe([]);
    fakes.api.me.member.isOwner = true;
    await renderBefore();
    expect(screen.getByText('Responsável do produto')).toBeInTheDocument();
    expect(screen.queryByText(/Grupo/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Treinamento/ })).not.toBeInTheDocument();
  });

  it('Continuar abre o primeiro passo que falta: o termo, aceito só com a caixa marcada', async () => {
    await renderBefore();
    await click('Continuar');
    const accept = await screen.findByRole('button', { name: 'Aceitar' });
    expect(accept).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Li e aceito o termo'));
    await click('Aceitar');
    expect(fakes.api.steps).toEqual([{ step: 'confidentiality', version: 1 }]);
    await waitFor(() => expect(screen.getAllByText('falta')).toHaveLength(3));
    expect(screen.getByText(/^Aceito /)).toBeInTheDocument();
  });

  it('a LGPD vai parte por parte e a última conclui', async () => {
    fakes.api.me.onboardingDone.confidentiality = true;
    await renderBefore();
    await click(/LGPD para a equipe/);
    const progress = await screen.findByRole('progressbar');
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    await click('Próxima');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
    await click('Voltar à parte anterior');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    const total = Number(progress.getAttribute('aria-valuemax'));
    for (let part = 1; part < total; part += 1) await click('Próxima');
    await click('Concluí');
    expect(fakes.api.steps).toEqual([{ step: 'lgpdTraining', version: 1 }]);
    await waitFor(() => expect(screen.getByText(/^Concluído .* vale 12 meses$/)).toBeVisible());
  });

  it('contas: normaliza o @, recusa repetido e salva a lista', async () => {
    await renderBefore();
    await click(/Suas contas no Use Guide/);
    const field = await screen.findByLabelText('@ da conta');
    fireEvent.change(field, { target: { value: '@Ana.Jeri' } });
    await click('Incluir');
    expect(screen.getByText('@ana.jeri')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: 'ana.jeri' } });
    await click('Incluir');
    expect(screen.getByText('Este @ já está na lista.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: 'a..b' } });
    await click('Incluir');
    expect(
      screen.getByText('Use o @ como aparece no app: letras, números, ponto ou sublinhado.')
    ).toBeInTheDocument();
    await click('Salvar');
    expect(fakes.api.me.declaredUsernames).toEqual(['ana.jeri']);
    expect(fakes.toasts).toEqual(['Contas salvas.']);
  });

  it('contas: "Não tenho conta" tira a lista e salva vazio; sem nada, Salvar fica desligado', async () => {
    await renderBefore();
    await click(/Suas contas no Use Guide/);
    expect(await screen.findByRole('button', { name: 'Salvar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('@ da conta'), { target: { value: 'ana.jeri' } });
    await click('Incluir');
    fireEvent.click(screen.getByLabelText('Não tenho conta no Use Guide'));
    expect(screen.queryByText('@ana.jeri')).not.toBeInTheDocument();
    expect(screen.getByLabelText('@ da conta')).toBeDisabled();
    await click('Salvar');
    expect(fakes.api.me.declaredUsernames).toEqual([]);
    expect(fakes.api.me.onboardingDone.declarations).toBe(true);
  });

  it('contas: @ que não existe mostra o erro do servidor', async () => {
    fakes.api.failNext('declareAccounts', 'USERNAME_NOT_FOUND');
    await renderBefore();
    await click(/Suas contas no Use Guide/);
    fireEvent.change(await screen.findByLabelText('@ da conta'), { target: { value: 'ninguem' } });
    await click('Incluir');
    await click('Salvar');
    expect(
      await screen.findByText('Um dos @ não existe no Use Guide. Confira e tente de novo.')
    ).toBeInTheDocument();
  });

  it('o treinamento mostra o papel a partir da definição do servidor e libera o papel', async () => {
    await renderBefore();
    await click(/Treinamento: Atendimento 1/);
    expect(await screen.findByText('ver os casos da fila')).toBeInTheDocument();
    expect(screen.getByText('responder na conversa do caso')).toBeInTheDocument();
    expect(screen.getByText('Atendimento 2')).toBeInTheDocument();
    expect(screen.getByText('Responsável do produto')).toBeInTheDocument();
    await click('Concluí');
    expect(fakes.api.steps).toEqual([{ step: 'roleTraining', version: 1, roleId: 'support1' }]);
  });

  it('com tudo feito, Continuar abre o console', async () => {
    Object.assign(fakes.api.me.onboardingDone, {
      confidentiality: true,
      lgpdTraining: true,
      declarations: true,
    });
    fakes.api.me.firstAccessComplete = true;
    await renderBefore();
    await click('Continuar');
    expect(openConsole).toHaveBeenCalledTimes(1);
  });

  it('o < antes do console abrir pede para sair; depois, volta ao console', async () => {
    await renderBefore();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(useUIStore.getState().confirmDialog?.title).toBe('Sair do console?');
    expect(openConsole).not.toHaveBeenCalled();
  });
});
