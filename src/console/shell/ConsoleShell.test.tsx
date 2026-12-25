import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryAuditApi } from '../../domain/audit/adapters/inMemoryAuditApi';
import type { InMemoryCaseworkApi } from '../../domain/casework/adapters/inMemoryCaseworkApi';
import type { InMemoryPaymentMonitorApi } from '../../domain/paymentmonitor/adapters/inMemoryPaymentMonitorApi';
import type { InMemoryStaffConsoleApi } from '../../domain/staff/adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../../domain/staff/adapters/inMemoryStaffSession';
import type { ConsoleMe } from '../../domain/staff/types/staffConsole';
import { ThemeProvider } from '../../shared/context/ThemeContext';
import { consoleI18n, consoleI18nReady } from '../../shared/i18n/consoleI18n';
import { useUIStore } from '../../shared/stores/useUIStore';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
  audit: null as unknown as InMemoryAuditApi,
  casework: null as unknown as InMemoryCaseworkApi,
  monitor: null as unknown as InMemoryPaymentMonitorApi,
  toasts: [] as string[],
  reload: vi.fn(),
}));
vi.mock('../../domain/staff/factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));
vi.mock('../../domain/audit/factory', () => ({ getAuditApi: () => fakes.audit }));
vi.mock('../../domain/casework/factory', () => ({ getCaseworkApi: () => fakes.casework }));
vi.mock('../../domain/paymentmonitor/factory', () => ({
  getPaymentMonitorApi: () => fakes.monitor,
}));
vi.mock('../../ui/lazy/loadChunk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../ui/lazy/loadChunk')>()),
  reloadWithFreshHtml: () => fakes.reload(),
}));
vi.mock('sonner', () => ({
  toast: {
    success: (text: string) => fakes.toasts.push(text),
    error: (text: string) => fakes.toasts.push(text),
  },
}));

const { InMemoryStaffSession: Session, signedInStaffAccount } = await import(
  '../../domain/staff/adapters/inMemoryStaffSession'
);
const { InMemoryStaffConsoleApi: Api } = await import(
  '../../domain/staff/adapters/inMemoryStaffConsoleApi'
);
const { staffConsoleMe, staffGrantView, staffGroupView, staffMemberView, STAFF_FIXTURE_AT } =
  await import('../../domain/staff/adapters/inMemoryStaffFixtures');
const { InMemoryAuditApi: Audit } = await import('../../domain/audit/adapters/inMemoryAuditApi');
const { InMemoryCaseworkApi: Casework } = await import(
  '../../domain/casework/adapters/inMemoryCaseworkApi'
);
const { caseSummary } = await import('../../domain/casework/adapters/inMemoryCaseworkFixtures');
const { InMemoryPaymentMonitorApi: Monitor } = await import(
  '../../domain/paymentmonitor/adapters/inMemoryPaymentMonitorApi'
);
const { paymentMonitorPages } = await import(
  '../../domain/paymentmonitor/components/paymentMonitorPages'
);
const { caseworkPages } = await import('../../domain/casework/components/caseworkPages');
const { StaffSessionProvider } = await import('../../domain/staff');
const { staffConsolePages } = await import('../../domain/staff/components/team/staffConsolePages');
const { auditPages } = await import('../../domain/audit/components/auditPages');
const { ConsoleRoutes } = await import('../ConsoleRoutes');

let people = 0;

/** A própria pessoa com o console aberto; cada teste tem um uid, para não herdar o que o outro leu. */
function insideMe(permissions: string[]): ConsoleMe {
  const me = staffConsoleMe();
  people += 1;
  return {
    ...me,
    member: {
      ...me.member,
      uid: `staff-shell-${people}`,
      status: 'active',
      onboarding: {
        confidentialityAcceptedAt: STAFF_FIXTURE_AT,
        confidentialityVersion: 1,
        lgpdTrainingAt: STAFF_FIXTURE_AT,
        lgpdTrainingVersion: 1,
        roleTrainings: {},
        declarationsAt: STAFF_FIXTURE_AT,
      },
    },
    permissions,
    firstAccessComplete: true,
    onboardingDone: {
      confidentiality: true,
      lgpdTraining: true,
      declarations: true,
      roleTrainings: { support1: false },
    },
  };
}

function Where() {
  return <output aria-label="endereço">{useLocation().pathname}</output>;
}

async function renderAt(path: string) {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <StaffSessionProvider>
            <ConsoleRoutes />
            <Where />
          </StaffSessionProvider>
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  await screen.findByRole('navigation', { name: 'Ferramentas' });
}

const path = () => screen.getByRole('status', { name: 'endereço' }).textContent;

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

function desktop(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

describe('Casca do console (IN0, EQ1, AU1, EN5, EN6)', () => {
  beforeAll(async () => {
    Element.prototype.scrollIntoView = vi.fn();
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.session.account = signedInStaffAccount();
    fakes.api = new Api();
    fakes.audit = new Audit();
    fakes.casework = new Casework();
    fakes.monitor = new Monitor();
    fakes.toasts.length = 0;
    desktop(false);
  });

  afterEach(async () => {
    await act(async () => {
      await staffConsolePages.closeAll();
      await auditPages.closeAll();
      await caseworkPages.closeAll();
      await paymentMonitorPages.closeAll();
    });
    window.history.replaceState(null, '');
    useUIStore.setState({ confirmDialog: null });
  });

  it('celular: o Início mostra as ferramentas do papel e o selo do que espera você', async () => {
    fakes.api.me = insideMe(['staff.read', 'grant.approve', 'audit.read.own']);
    fakes.api.members = [staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' })];
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(
      within(tools)
        .getAllByRole('button')
        .map((button) => button.textContent)
    ).toEqual(['Início', 'Equipe1', 'Auditoria']);
    expect(await within(tools).findByRole('button', { name: 'Equipe (1)' })).toBeInTheDocument();
    expect(await screen.findByText('Concessões para aprovar')).toBeInTheDocument();
    expect(screen.getByText('Rui P. → Atendimento 1')).toBeInTheDocument();
  });

  it('IN0: revisão aberta vem primeiro em Para você, com o prazo destacado, e soma no selo', async () => {
    // 13 de dezembro de 2026, 10:00 em Brasília: a revisão termina amanhã, dia 14.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T13:00:00.000Z'));
    fakes.api.me = insideMe(['staff.read', 'group.manage', 'grant.approve', 'audit.read.own']);
    fakes.api.members = [staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' })];
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    const item = {
      groupId: 'group-0',
      groupName: 'Atendimento pt-BR',
      roleId: 'support1' as const,
      since: '2026-09-02T12:00:00.000Z',
      endsAt: null,
      trainingCurrent: true,
      ownedGroups: 0,
    };
    fakes.api.review = {
      cycle: {
        id: '2026-12',
        opensAt: '2026-12-01T03:00:00.000Z',
        closesAt: '2026-12-15T02:59:59.999Z',
      },
      nextOpensAt: '2027-03-01T03:00:00.000Z',
      items: [
        { ...item, grantId: 'grant-rui', uid: 'staff-rui', displayName: 'Rui P.', kept: false },
        { ...item, grantId: 'grant-lia', uid: 'staff-lia', displayName: 'Lia S.', kept: false },
        { ...item, grantId: 'grant-bia', uid: 'staff-bia', displayName: 'Bia M.', kept: true },
      ],
    };
    try {
      await renderAt('/');
      const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
      expect(await within(tools).findByRole('button', { name: 'Equipe (3)' })).toBeInTheDocument();
      const forYou = await screen.findByRole('list', { name: 'Para você' });
      const [first] = within(forYou).getAllByRole('button');
      if (!first) throw new Error('Para você sem linhas');
      expect(first).toHaveTextContent('Revisão de acessos');
      expect(first).toHaveTextContent('faltam 2 de 3 · termina amanhã');
      expect(within(first).getByText('termina amanhã').closest('.text-warn')).not.toBeNull();
      await click(first);
      await waitFor(() => expect(staffConsolePages.getPages()).toEqual([{ view: 'review' }]));
    } finally {
      vi.useRealTimers();
    }
  });

  it('IN0: grupo sem quem cuida vem primeiro em Para você, soma no selo e abre o grupo (D46)', async () => {
    fakes.api.me = insideMe([
      'staff.read',
      'group.manage',
      'grant.approve',
      'org.manage',
      'audit.read.own',
    ]);
    fakes.api.members = [staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' })];
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    fakes.api.groups = [
      staffGroupView(),
      staffGroupView({
        id: 'group-1',
        name: 'Compras en e fr',
        ownerGap: { cause: 'offboarded', roleId: null, at: null },
      }),
    ];
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(await within(tools).findByRole('button', { name: 'Equipe (2)' })).toBeInTheDocument();
    const forYou = await screen.findByRole('list', { name: 'Para você' });
    const [first] = within(forYou).getAllByRole('button');
    if (!first) throw new Error('Para você sem linhas');
    expect(first).toHaveTextContent('Grupo sem quem cuida');
    expect(first).toHaveTextContent('Compras en e fr · escolher quem cuida');
    expect(first.querySelector('svg')?.closest('.text-warn')).not.toBeNull();
    await click(first);
    await waitFor(() =>
      expect(staffConsolePages.getPages()).toEqual([{ view: 'group', groupId: 'group-1' }])
    );
  });

  it('IN0: sem org.manage, grupo sem quem cuida não aparece (só quem escolhe o dono vê)', async () => {
    fakes.api.me = insideMe(['staff.read', 'group.manage', 'grant.approve', 'audit.read.own']);
    fakes.api.members = [staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' })];
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    fakes.api.groups = [
      staffGroupView({ ownerGap: { cause: 'offboarded', roleId: null, at: null } }),
    ];
    await renderAt('/');
    expect(await screen.findByText('Concessões para aprovar')).toBeInTheDocument();
    expect(screen.queryByText('Grupo sem quem cuida')).not.toBeInTheDocument();
  });

  it('D54: Casos com selo e prazo no Início, e o atendimento abre por cima da lista', async () => {
    fakes.api.me = insideMe(['case.read', 'case.reply', 'record.read', 'audit.read.own']);
    fakes.casework.lists = {
      mine: [
        [
          caseSummary({ dueAt: '2099-12-10T21:00:00.000Z' }),
          caseSummary({ id: 'case-2', dueAt: '2099-12-09T21:00:00.000Z' }),
          // Esperando resposta não pede nada agora: fora do selo.
          caseSummary({ id: 'case-3', state: 'waiting', waitingFor: 'requester' }),
        ],
      ],
    };
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(await within(tools).findByRole('button', { name: 'Casos (2)' })).toBeInTheDocument();
    expect(
      within(tools)
        .getAllByRole('button')
        .map((button) => button.textContent)
    ).toEqual(['Início', 'Casos2', 'Busca', 'Auditoria']);
    const forYou = await screen.findByRole('list', { name: 'Para você' });
    const row = within(forYou).getByRole('button', { name: /Casos com você/ });
    expect(row).toHaveTextContent('Próximo prazo: 9 de dez.');
    await click(row);
    await waitFor(() => expect(path()).toBe('/casos'));
    const [first] = await screen.findAllByRole('button', { name: /AT-4CVH-6P2F/ });
    if (!first) throw new Error('lista de casos vazia');
    await click(first);
    await waitFor(() => expect(caseworkPages.getPages()).toEqual([{ view: 'case', id: 'case-1' }]));
    await click(await screen.findByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(caseworkPages.getPages()).toEqual([]));
    expect(path()).toBe('/casos');
  });

  it('D54: a Operação técnica vê Casos pelos incidentes, mas não a Busca', async () => {
    fakes.api.me = insideMe(['incident.manage']);
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(within(tools).getByRole('button', { name: 'Casos' })).toBeInTheDocument();
    expect(within(tools).queryByRole('button', { name: 'Busca' })).not.toBeInTheDocument();
  });

  it('D56: Financeiro só para quem confere os pagamentos, e o achado abre o caso por cima', async () => {
    fakes.api.me = insideMe(['reconciliation.read', 'case.read']);
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(within(tools).queryByRole('button', { name: 'Sistema' })).not.toBeInTheDocument();
    await click(within(tools).getByRole('button', { name: 'Financeiro' }));
    await click(await screen.findByRole('button', { name: /Reembolso feito fora do app/ }));
    await waitFor(() => expect(caseworkPages.getPages()).toEqual([{ view: 'case', id: 'case-9' }]));
    expect(path()).toBe('/financeiro');
  });

  it('D56: o passo a passo abre por cima de Sistema, e o < volta', async () => {
    fakes.api.me = insideMe(['ops.read']);
    await renderAt('/');
    const tools = await screen.findByRole('navigation', { name: 'Ferramentas' });
    await click(within(tools).getByRole('button', { name: 'Sistema' }));
    await click(await screen.findByRole('button', { name: /Avisos do Stripe parados/ }));
    expect(await screen.findByRole('heading', { name: 'Corrija a causa' })).toBeInTheDocument();
    const back = screen.getAllByRole('button', { name: 'Voltar' }).at(-1);
    await click(back as HTMLElement);
    await waitFor(() => expect(paymentMonitorPages.getPages()).toEqual([]));
    expect(path()).toBe('/sistema');
  });

  it('sem trabalho com casos, o console não pergunta por eles', async () => {
    fakes.api.me = insideMe(['staff.read']);
    await renderAt('/');
    await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(fakes.casework.calls).toEqual([]);
  });

  it('D47: versão nova entra embaixo, fora das páginas, e Atualizar recarrega com o HTML novo', async () => {
    fakes.api.me = insideMe(['staff.read', 'audit.read.own']);
    fakes.reload.mockClear();
    const entry = document.createElement('script');
    entry.type = 'module';
    entry.src = '/assets/console-old.js';
    document.head.append(entry);
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"entry":"/assets/console-new.js"}'));
    const listening = vi.spyOn(document, 'addEventListener');
    try {
      await renderAt('/');
      // A tela aparece antes de o React registrar quem escuta a volta da aba.
      await waitFor(() =>
        expect(listening).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
      );
      expect(screen.queryByText('Versão nova do console')).not.toBeInTheDocument();
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      const title = await screen.findByText('Versão nova do console');
      expect(screen.getByText('Atualize quando terminar o que está fazendo.')).toBeInTheDocument();
      const region = title.closest('[role="status"]');
      if (!(region instanceof HTMLElement)) throw new Error('faixa fora da região de aviso');
      // A pilha vem antes e encolhe; a área segura do aparelho passa para a faixa.
      const column = region.parentElement;
      expect(column?.style.getPropertyValue('--page-safe-bottom')).toBe('0px');
      expect(region.previousElementSibling).toContainElement(
        screen.getByRole('navigation', { name: 'Ferramentas' })
      );
      expect(fakes.reload).not.toHaveBeenCalled();
      await click(within(region).getByRole('button', { name: 'Atualizar' }));
      expect(fakes.reload).toHaveBeenCalledTimes(1);
      expect(String(fetchSpy.mock.calls[0]?.[0])).toMatch(/^\/console-version\.json\?t=/);
    } finally {
      entry.remove();
      listening.mockRestore();
      fetchSpy.mockRestore();
    }
  });

  it('celular: a ferramenta entra por cima do Início, e o < volta', async () => {
    fakes.api.me = insideMe(['staff.read', 'audit.read.own']);
    await renderAt('/');
    await click(screen.getByRole('button', { name: 'Equipe' }));
    await waitFor(() => expect(path()).toBe('/equipe'));
    expect(await screen.findByText('Pessoas, grupos, papéis e acesso')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(path()).toBe('/'));
  });

  it('EN5: link para uma ferramenta fora do papel explica e mostra quem cuida do grupo', async () => {
    fakes.api.me = insideMe(['audit.read.own']);
    await renderAt('/equipe');
    expect(await screen.findByText('Esta página não está no seu papel')).toBeInTheDocument();
    expect(screen.getByText('Elisa T. · Atendimento pt-BR')).toBeInTheDocument();
    const tools = screen.getByRole('navigation', { name: 'Ferramentas' });
    expect(within(tools).queryByRole('button', { name: 'Equipe' })).not.toBeInTheDocument();
  });

  it('endereço desconhecido volta ao Início', async () => {
    fakes.api.me = insideMe([]);
    await renderAt('/nao-existe');
    await waitFor(() => expect(path()).toBe('/'));
    expect(await screen.findByText('Nada para você agora')).toBeInTheDocument();
  });

  it('EN6: Minha conta abre por cima; sair de todos os aparelhos pede confirmação', async () => {
    fakes.api.me = insideMe([]);
    await renderAt('/');
    await click(screen.getByRole('button', { name: 'Minha conta' }));
    expect(await screen.findByRole('button', { name: /Meus papéis/ })).toBeInTheDocument();
    await click(screen.getByRole('button', { name: /Sair de todos os aparelhos/ }));
    const dialog = useUIStore.getState().confirmDialog;
    expect(dialog?.title).toBe('Sair de todos os aparelhos?');
    await act(async () => {
      dialog?.onConfirm();
    });
    await waitFor(() => expect(path()).toBe('/entrar'));
    expect(fakes.api.writes.map((write) => write.method)).toContain('revokeOwnSessions');
  });

  it('EN6: treinamento que falta leva ao Antes de começar', async () => {
    fakes.api.me = insideMe([]);
    await renderAt('/');
    await click(screen.getByRole('button', { name: 'Minha conta' }));
    await click(await screen.findByRole('button', { name: /Termo e treinamentos/ }));
    await click(await screen.findByRole('button', { name: /Treinamento: Atendimento 1/ }));
    await waitFor(() => expect(path()).toBe('/antes-de-comecar'));
  });

  it('computador: trilho à esquerda, barra de cima e a Auditoria em tabela', async () => {
    desktop(true);
    fakes.api.me = insideMe(['audit.read.own']);
    fakes.api.groups = [staffGroupView()];
    await renderAt('/');
    const rail = await screen.findByRole('navigation', { name: 'Ferramentas' });
    expect(screen.getByRole('heading', { name: 'Início' })).toBeInTheDocument();
    await click(within(rail).getByRole('button', { name: 'Auditoria' }));
    await waitFor(() => expect(path()).toBe('/auditoria'));
    expect(await screen.findByRole('table', { name: 'Auditoria' })).toBeInTheDocument();
    expect(screen.getByText('Tudo que a equipe faz e lê')).toBeInTheDocument();
  });
});
