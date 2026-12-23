import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import type { InMemoryStaffConsoleApi } from '../../adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../../adapters/inMemoryStaffSession';
import type { ConsoleMe } from '../../types/staffConsole';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
  toasts: [] as string[],
}));
vi.mock('../../factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));
vi.mock('sonner', () => ({
  toast: {
    success: (text: string) => fakes.toasts.push(text),
    error: (text: string) => fakes.toasts.push(text),
  },
}));

const { InMemoryStaffSession: Session } = await import('../../adapters/inMemoryStaffSession');
const { InMemoryStaffConsoleApi: Api } = await import('../../adapters/inMemoryStaffConsoleApi');
const {
  staffConsoleMe,
  staffGrantView,
  staffGroupView,
  staffInviteView,
  staffMemberView,
  staffRoleView,
} = await import('../../adapters/inMemoryStaffFixtures');
const { StaffTeamRoot } = await import('./StaffTeamRoot');
const { useStaffConsoleStack } = await import('./useStaffConsoleStack');
const { staffConsolePages } = await import('./staffConsolePages');

// Páginas sob demanda: carregadas antes, como faz o pré-carregamento do console, para o teste não
// depender de quanto a máquina demora para preparar o módulo na primeira vez.
beforeAll(async () => {
  await import('./StaffConsolePageView');
});

const ACCESS_ADMIN = [
  'staff.read',
  'staff.invite',
  'staff.offboard',
  'group.manage',
  'grant.request',
  'grant.approve',
  'org.manage',
];
let people = 0;

/** Quem cuida do acesso, com um uid por teste (os dados da equipe ficam guardados por pessoa). */
function accessAdmin(): ConsoleMe {
  const me = staffConsoleMe(['accessAdmin']);
  people += 1;
  return {
    ...me,
    member: {
      ...me.member,
      uid: `staff-admin-${people}`,
      displayName: 'Elisa T.',
      status: 'active',
    },
    permissions: ACCESS_ADMIN,
    firstAccessComplete: true,
  };
}

/** A Equipe como no console: EQ1 na base e as páginas por cima. */
function Team({ me }: { me: ConsoleMe }) {
  const stack = useStaffConsoleStack(me, { openBefore: () => undefined });
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        { key: 'root', navBar: false, bare: true, render: () => <StaffTeamRoot me={me} /> },
        ...stack.entries,
      ]}
    />
  );
}

function renderTeam(me: ConsoleMe) {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <Team me={me} />
    </I18nextProvider>
  );
}

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
/** A ação do rodapé (a aba "Aprovar" tem o mesmo nome). */
const submitButton = (name: string) => {
  const found = screen
    .getAllByRole('button', { name })
    .find((element) => element.getAttribute('type') === 'submit');
  if (!found) throw new Error(`sem o botão ${name}`);
  return found;
};

describe('Equipe (EQ1–EQ10c)', () => {
  let me: ConsoleMe;

  beforeAll(async () => {
    Element.prototype.scrollIntoView = vi.fn();
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
    fakes.toasts.length = 0;
    me = accessAdmin();
    fakes.api.me = me;
    fakes.api.roles = [
      staffRoleView('support1'),
      { ...staffRoleView('accessAdmin'), permissions: ACCESS_ADMIN },
    ];
    fakes.api.groups = [staffGroupView({ ownerUid: me.member.uid })];
    fakes.api.members = [
      { ...me.member },
      staffMemberView({
        uid: 'staff-rui',
        displayName: 'Rui P.',
        grants: [
          {
            grantId: 'grant-rui',
            roleId: 'support1',
            groupId: 'group-0',
            scope: { queues: [], locales: ['pt-BR'], destinations: [] },
            since: '2026-12-08T12:00:00.000Z',
            endsAt: null,
            reviewedAt: null,
            trainedAt: '2026-12-08T12:00:00.000Z',
          },
        ],
      }),
    ];
  });

  afterEach(async () => {
    await act(async () => {
      await staffConsolePages.closeAll();
    });
    window.history.replaceState(null, '');
  });

  it('EQ1: com uma pessoa ativa, a linha das pessoas fica no singular', async () => {
    fakes.api.members = [{ ...me.member }];
    renderTeam(me);
    expect(await screen.findByText('1 ativa · 0 no primeiro acesso')).toBeInTheDocument();
  });

  it('EQ3 → desligar: motivo obrigatório da lista, aviso e volta para Pessoas', async () => {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Desligar'));
    expect(await screen.findByText('Desligar Rui P.?')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Desligar agora' }));
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    expect(fakes.api.writes).toEqual([]);

    await click(screen.getByRole('radio', { name: 'Saiu da empresa' }));
    await click(screen.getByRole('button', { name: 'Desligar agora' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'offboardMember',
          id: 'staff-rui',
          body: { reason: 'leftCompany', newOwners: {} },
        },
      ])
    );
    expect(fakes.toasts).toEqual(['Rui P. foi desligada.']);
    await waitFor(() => expect(staffConsolePages.getPages()).toEqual([{ view: 'people' }]));
  });

  it('EQ3b: propor papel escolhe o grupo e o motivo; sem aprovação ainda, avisa que espera', async () => {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Propor papel'));
    await click(await screen.findByRole('radio', { name: /Atendimento pt-BR/ }));
    await click(screen.getByRole('radio', { name: 'Cobertura da equipe' }));
    await click(screen.getByRole('button', { name: 'Enviar proposta' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'proposeGrant',
          body: { uid: 'staff-rui', groupId: 'group-0', reason: 'coverage' },
        },
      ])
    );
    expect(fakes.toasts).toEqual(['Proposta enviada. Ela vale 24 h esperando a aprovação.']);
  });

  it('EQ3c: encerrar um papel pelo nome dele, com motivo', async () => {
    fakes.api.grants = [staffGrantView({ id: 'grant-rui', uid: 'staff-rui', status: 'active' })];
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Encerrar Atendimento 1'));
    expect(await screen.findByText('Encerrar Atendimento 1?')).toBeInTheDocument();
    await click(screen.getByRole('radio', { name: 'Mudou de papel' }));
    await click(screen.getByRole('button', { name: 'Encerrar papel' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        { method: 'revokeGrant', id: 'grant-rui', body: { reason: 'roleChange', newOwners: {} } },
      ])
    );
    expect(fakes.toasts).toEqual(['Papel encerrado.']);
  });

  it('EQ10c: tocar num convite aberto leva a cancelar, com motivo', async () => {
    fakes.api.invites = [staffInviteView()];
    renderTeam(me);
    await click(await button(/^Convites/));
    await click(await button(/rui@atende\.com\.br/));
    await click(await screen.findByRole('radio', { name: 'E-mail errado' }));
    await click(screen.getByRole('button', { name: 'Cancelar convite' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        { method: 'revokeInvite', id: 'invite-0', body: { reason: 'wrongEmail' } },
      ])
    );
    expect(fakes.toasts).toEqual(['Convite cancelado.']);
  });

  it('EQ9b: aprovar pede o motivo e manda exatamente a proposta', async () => {
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    renderTeam(me);
    await click(await button(/^Concessões/));
    await click(await button(/Rui P\./));
    const facts = await screen.findByLabelText('Aprovar concessão');
    expect(within(facts).getByText('Atendimento 1')).toBeInTheDocument();
    await click(screen.getByRole('radio', { name: 'Justificado' }));
    await click(submitButton('Aprovar'));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'decideGrant',
          id: 'grant-pending',
          body: { approve: true, reason: 'justified' },
        },
      ])
    );
    expect(fakes.toasts).toEqual(['Concessão aprovada.']);
  });

  it('EQ9c: sem outra pessoa para aprovar, pede a senha e o código e tenta de novo', async () => {
    fakes.api.grants = [staffGrantView({ uid: 'staff-rui', canDecide: true })];
    fakes.api.failNext('decideGrant', 'STEP_UP_REQUIRED');
    fakes.session.signInResult = { status: 'secondFactor', method: 'totp' };
    const confirm = vi.spyOn(fakes.session, 'confirmSecondFactor');
    renderTeam(me);
    await click(await button(/^Concessões/));
    await click(await button(/Rui P\./));
    await click(await screen.findByRole('radio', { name: 'Justificado' }));
    await click(submitButton('Aprovar'));

    const dialog = await screen.findByRole('dialog', { name: 'Aprovar a sua proposta?' });
    fireEvent.change(within(dialog).getByLabelText('Senha'), { target: { value: 'senha-certa' } });
    await click(within(dialog).getByRole('button', { name: 'Continuar' }));
    fireEvent.paste(await within(dialog).findByLabelText('Número 1 de 6'), {
      clipboardData: { getData: () => '123456' },
    });
    await waitFor(() => expect(confirm).toHaveBeenCalledWith('123456'));
    await waitFor(() =>
      expect(fakes.api.writes.map((write) => write.method)).toEqual(['decideGrant'])
    );
    expect(fakes.toasts).toEqual(['Concessão aprovada.']);
    // A folha da senha sai do histórico antes de a página fechar; antes, a página ficava aberta.
    await waitFor(() =>
      expect(staffConsolePages.getPages().map((page) => page.view)).not.toContain('decide')
    );
  });

  it('EQ10 → EQ10b: o link do convite aparece uma vez, só na página', async () => {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button('Convidar pessoa'));
    fireEvent.change(await screen.findByLabelText('E-mail de trabalho'), {
      target: { value: 'ana@atende.com.br' },
    });
    await click(screen.getByRole('radio', { name: /Atendimento pt-BR/ }));
    await click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('Envie o link para ana@atende.com.br')).toBeInTheDocument();
    expect(screen.getByText(/\/convite#token-invite-new-1$/)).toBeInTheDocument();
    expect(fakes.api.writes).toEqual([
      { method: 'createInvite', body: { workEmail: 'ana@atende.com.br', groupId: 'group-0' } },
    ]);
    expect(JSON.stringify(window.history.state)).not.toContain('token');
  });

  it('EQ5b: grupo novo com papel, idiomas e dono, sem validade; abre a página do grupo', async () => {
    fakes.api.handover = {
      groups: [],
      candidates: [
        { uid: me.member.uid, displayName: 'Elisa T.', roleId: 'accessAdmin', isOwner: false },
      ],
    };
    renderTeam(me);
    await click(await button(/^Grupos/));
    await click(await button('Novo grupo'));
    fireEvent.change(await screen.findByLabelText('Nome'), { target: { value: 'Compras pt-BR' } });
    fireEvent.change(screen.getByLabelText('Papel'), { target: { value: 'support1' } });
    await click(screen.getByRole('checkbox', { name: 'en' }));
    await click(screen.getByRole('checkbox', { name: 'fr' }));
    await click(screen.getByRole('button', { name: 'Criar grupo' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'createGroup',
          body: {
            name: 'Compras pt-BR',
            roleId: 'support1',
            scope: { queues: [], locales: ['pt-BR'], destinations: [] },
            ownerUid: me.member.uid,
          },
        },
      ])
    );
    await waitFor(() =>
      expect(staffConsolePages.getPages().at(-1)).toEqual({ view: 'group', groupId: 'group-new-1' })
    );
  });
});

describe('acesso temporário e revisão trimestral (D45)', () => {
  let me: ConsoleMe;
  // 10 de dezembro de 2026, 10:00 em Brasília: a revisão de dezembro está aberta até o dia 14.
  const NOW = new Date('2026-12-10T13:00:00.000Z');
  const reviewItem = (grantId: string, uid: string, displayName: string, kept = false) => ({
    grantId,
    uid,
    displayName,
    groupId: 'group-0',
    groupName: 'Atendimento pt-BR',
    roleId: 'support1' as const,
    since: '2026-09-02T12:00:00.000Z',
    endsAt: null,
    kept,
    trainingCurrent: true,
    ownedGroups: 0,
  });

  beforeAll(async () => {
    Element.prototype.scrollIntoView = vi.fn();
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    fakes.session = new Session();
    fakes.api = new Api();
    fakes.toasts.length = 0;
    me = accessAdmin();
    fakes.api.me = me;
    fakes.api.roles = [
      staffRoleView('support1'),
      { ...staffRoleView('accessAdmin'), permissions: ACCESS_ADMIN },
    ];
    fakes.api.groups = [staffGroupView({ ownerUid: me.member.uid })];
    fakes.api.members = [
      { ...me.member },
      staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' }),
    ];
    fakes.api.review = {
      cycle: {
        id: '2026-12',
        opensAt: '2026-12-01T03:00:00.000Z',
        closesAt: '2026-12-15T02:59:59.999Z',
      },
      nextOpensAt: '2027-03-01T03:00:00.000Z',
      items: [
        reviewItem('grant-rui', 'staff-rui', 'Rui P.'),
        reviewItem('grant-lia', 'staff-lia', 'Lia S.'),
        reviewItem('grant-bia', 'staff-bia', 'Bia M.', true),
      ],
    };
  });

  afterEach(async () => {
    vi.useRealTimers();
    await act(async () => {
      await staffConsolePages.closeAll();
    });
    window.history.replaceState(null, '');
  });

  it('EQ1: a linha da revisão diz quantas faltam e quando termina', async () => {
    renderTeam(me);
    expect(
      await screen.findByText('dezembro · faltam 2 de 3 · termina em 4 dias')
    ).toBeInTheDocument();
  });

  it('EQ1: fora da revisão, diz quando abre a próxima', async () => {
    fakes.api.review = { cycle: null, nextOpensAt: '2027-03-01T03:00:00.000Z', items: [] };
    renderTeam(me);
    expect(await screen.findByText('abre em 1º de março')).toBeInTheDocument();
  });

  it('EQ11: manter é um toque, avisa o leitor de tela e conta como feita', async () => {
    const names = () =>
      screen.getAllByText(/^(Rui P\.|Lia S\.|Bia M\.)$/).map((element) => element.textContent);
    renderTeam(me);
    await click(await button(/^Revisão de acessos/));
    expect(await screen.findByText('1 de 3 feitas · faltam 2')).toBeInTheDocument();
    expect(names()).toEqual(['Rui P.', 'Lia S.', 'Bia M.']);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    await click(screen.getByRole('button', { name: 'Manter Atendimento 1 de Rui P.' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([{ method: 'keepGrant', id: 'grant-rui', body: null }])
    );
    expect(await screen.findByText('2 de 3 feitas · falta 1')).toBeInTheDocument();
    expect(screen.getByText('Mantida: Rui P. · Atendimento 1')).toBeInTheDocument();
    // Quem foi mantido fica no lugar: a próxima pessoa não sobe para baixo do dedo.
    expect(names()).toEqual(['Rui P.', 'Lia S.', 'Bia M.']);
    expect(
      screen.queryByRole('button', { name: 'Manter Atendimento 1 de Rui P.' })
    ).not.toBeInTheDocument();
  });

  it('EQ11 → EQ11b: tirar pede o motivo de encerrar papel e tira a pessoa da revisão', async () => {
    fakes.api.grants = [staffGrantView({ id: 'grant-lia', uid: 'staff-lia', status: 'active' })];
    renderTeam(me);
    await click(await button(/^Revisão de acessos/));
    await click(await button('Tirar Atendimento 1 de Lia S.'));
    expect(await screen.findByText('Tirar Atendimento 1 de Lia S.?')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Tirar agora' }));
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    expect(fakes.api.writes).toEqual([]);

    await click(screen.getByRole('radio', { name: 'Mudou de papel' }));
    await click(screen.getByRole('button', { name: 'Tirar agora' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'revokeGrant',
          id: 'grant-lia',
          body: { reason: 'roleChange', newOwners: {}, inReview: true },
        },
      ])
    );
    expect(fakes.toasts).toEqual(['Papel tirado.']);
    await waitFor(() => expect(staffConsolePages.getPages()).toEqual([{ view: 'review' }]));
    expect(await screen.findByText('1 de 2 feitas · falta 1')).toBeInTheDocument();
  });

  it('EQ11: fora da revisão, diz quando abre a próxima', async () => {
    fakes.api.review = { cycle: null, nextOpensAt: '2027-03-01T03:00:00.000Z', items: [] };
    renderTeam(me);
    await click(await button(/^Revisão de acessos/));
    expect(await screen.findByText('Nenhuma revisão aberta')).toBeInTheDocument();
    expect(
      screen.getByText('A próxima abre em 1º de março e fica aberta por 14 dias.')
    ).toBeInTheDocument();
  });

  it('EQ10: convite temporário pede o dia de fim, de amanhã até 180 dias', async () => {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button('Convidar pessoa'));
    fireEvent.change(await screen.findByLabelText('E-mail de trabalho'), {
      target: { value: 'ana@atende.com.br' },
    });
    await click(screen.getByRole('radio', { name: /Atendimento pt-BR/ }));
    expect(screen.getByText('O dono do grupo revisa a cada 3 meses.')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Temporário' }));
    const until = screen.getByLabelText('Até');
    expect(until).toHaveAttribute('min', '2026-12-11');
    expect(until).toHaveAttribute('max', '2027-06-08');

    await click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    fireEvent.change(until, { target: { value: '2026-12-10' } });
    await click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('Escolha um dia de amanhã até 180 dias.')).toBeInTheDocument();
    expect(fakes.api.writes).toEqual([]);

    fireEvent.change(until, { target: { value: '2027-01-31' } });
    await click(screen.getByRole('button', { name: 'Criar convite' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'createInvite',
          body: { workEmail: 'ana@atende.com.br', groupId: 'group-0', endsOn: '2027-01-31' },
        },
      ])
    );
  });

  it('EQ3b: proposta temporária manda o dia de fim; voltar a sem data de fim tira o dia', async () => {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Propor papel'));
    await click(await screen.findByRole('radio', { name: /Atendimento pt-BR/ }));
    await click(screen.getByRole('radio', { name: 'Cobertura da equipe' }));
    await click(screen.getByRole('button', { name: 'Temporário' }));
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2027-01-31' } });
    await click(screen.getByRole('button', { name: 'Sem data de fim' }));
    expect(screen.queryByLabelText('Até')).not.toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Temporário' }));
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2027-02-15' } });
    await click(screen.getByRole('button', { name: 'Enviar proposta' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'proposeGrant',
          body: {
            uid: 'staff-rui',
            groupId: 'group-0',
            reason: 'coverage',
            endsOn: '2027-02-15',
          },
        },
      ])
    );
  });
});

describe('dono do grupo ao desligar, encerrar papel e tirar; grupo sem quem cuida (D46)', () => {
  let me: ConsoleMe;
  const attendance = { id: 'group-0', name: 'Atendimento pt-BR', roleId: 'support1', people: 3 };
  const english = { id: 'group-1', name: 'Atendimento en', roleId: 'support1', people: 0 };
  const ownerSelect = (group: string) =>
    screen.findByRole('combobox', { name: `Quem passa a cuidar de ${group}` });
  const choose = (select: HTMLElement, uid: string) =>
    act(async () => {
      fireEvent.change(select, { target: { value: uid } });
    });

  beforeAll(async () => {
    Element.prototype.scrollIntoView = vi.fn();
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
    fakes.toasts.length = 0;
    me = accessAdmin();
    fakes.api.me = me;
    fakes.api.roles = [
      staffRoleView('support1'),
      { ...staffRoleView('accessAdmin'), permissions: ACCESS_ADMIN },
    ];
    fakes.api.groups = [staffGroupView({ ownerUid: 'staff-rui' })];
    fakes.api.members = [
      { ...me.member },
      staffMemberView({ uid: 'staff-rui', displayName: 'Rui P.' }),
      staffMemberView({ uid: 'staff-ana', displayName: 'Ana L.' }),
    ];
    fakes.api.handover = {
      groups: [{ ...attendance, roleId: 'support1' }],
      candidates: [
        { uid: me.member.uid, displayName: 'Elisa T.', roleId: 'accessAdmin', isOwner: false },
        { uid: 'staff-ana', displayName: 'Ana L.', roleId: 'supportLead', isOwner: false },
      ],
    };
  });

  afterEach(async () => {
    await act(async () => {
      await staffConsolePages.closeAll();
    });
    window.history.replaceState(null, '');
  });

  async function openOffboard() {
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Desligar'));
  }

  it('EQ3b: sem quem cuide de cada grupo, não desliga e leva o foco ao grupo que falta', async () => {
    await openOffboard();
    expect(await screen.findByText('Grupos que Rui P. cuida · 1')).toBeInTheDocument();
    const select = await ownerSelect('Atendimento pt-BR');
    expect(select).toHaveValue('');
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual([
      'Escolha quem cuida',
      'Ana L. · Líder de atendimento',
      'Elisa T. (você) · Administrador de acesso',
    ]);

    await click(screen.getByRole('radio', { name: 'Saiu da empresa' }));
    await click(screen.getByRole('button', { name: 'Desligar agora' }));
    expect(await screen.findByText('Escolha quem passa a cuidar deste grupo.')).toBeInTheDocument();
    expect(select).toHaveFocus();
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(fakes.api.writes).toEqual([]);

    await choose(select, 'staff-ana');
    expect(screen.queryByText('Escolha quem passa a cuidar deste grupo.')).not.toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Desligar agora' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'offboardMember',
          id: 'staff-rui',
          body: { reason: 'leftCompany', newOwners: { 'group-0': 'staff-ana' } },
        },
      ])
    );
    expect(fakes.api.handoverRequests).toEqual([{ uid: 'staff-rui' }]);
    expect(fakes.api.groups[0]?.ownerUid).toBe('staff-ana');
    expect(fakes.toasts).toEqual(['Rui P. foi desligada.']);
  });

  it('EQ3b: grupo que chegou enquanto escolhia vem primeiro, como novo; nada é desligado', async () => {
    await openOffboard();
    await choose(await ownerSelect('Atendimento pt-BR'), 'staff-ana');
    await click(screen.getByRole('radio', { name: 'Saiu da empresa' }));
    fakes.api.handover = {
      ...fakes.api.handover,
      groups: [
        { ...attendance, roleId: 'support1' },
        { ...english, roleId: 'support1' },
      ],
    };
    fakes.api.failNext('offboardMember', 'OWNED_GROUPS_CHANGED');
    await click(screen.getByRole('button', { name: 'Desligar agora' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rui P. passou a cuidar de mais um grupo enquanto você escolhia: Atendimento en. Escolha quem cuida dele também. Nada foi desligado.'
    );
    expect(await screen.findByText('Grupos que Rui P. cuida · 2')).toBeInTheDocument();
    const [first, second] = screen.getAllByRole('combobox');
    expect(first).toHaveAccessibleName('Quem passa a cuidar de Atendimento en');
    expect(first).toHaveValue('');
    expect(second).toHaveValue('staff-ana');
    expect(screen.getByText('novo')).toBeInTheDocument();
    expect(screen.getByText('Atendimento 1 · nenhuma pessoa')).toBeInTheDocument();
    expect(fakes.api.writes).toEqual([]);
    expect(fakes.toasts).toEqual([]);

    if (!first) throw new Error('sem o campo do grupo novo');
    await choose(first, me.member.uid);
    await click(screen.getByRole('button', { name: 'Desligar agora' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'offboardMember',
          id: 'staff-rui',
          body: {
            reason: 'leftCompany',
            newOwners: { 'group-1': me.member.uid, 'group-0': 'staff-ana' },
          },
        },
      ])
    );
  });

  it('EQ3c: quem foi escolhido e não pode mais cuidar mostra o erro e relê a lista', async () => {
    fakes.api.grants = [staffGrantView({ id: 'grant-rui', uid: 'staff-rui', status: 'active' })];
    fakes.api.members = [
      { ...me.member },
      staffMemberView({
        uid: 'staff-rui',
        displayName: 'Rui P.',
        grants: [
          {
            grantId: 'grant-rui',
            roleId: 'support1',
            groupId: 'group-0',
            scope: { queues: [], locales: ['pt-BR'], destinations: [] },
            since: '2026-12-08T12:00:00.000Z',
            endsAt: null,
            reviewedAt: null,
            trainedAt: '2026-12-08T12:00:00.000Z',
          },
        ],
      }),
    ];
    renderTeam(me);
    await click(await button(/^Pessoas/));
    await click(await button(/Rui P\./));
    await click(await button('Encerrar Atendimento 1'));
    expect(
      await screen.findByText(
        'Sem este papel, Rui P. não pode mais cuidar de grupos: escolha quem passa a cuidar.'
      )
    ).toBeInTheDocument();
    await choose(await ownerSelect('Atendimento pt-BR'), 'staff-ana');
    await click(screen.getByRole('radio', { name: 'Mudou de papel' }));
    fakes.api.handover = {
      ...fakes.api.handover,
      candidates: fakes.api.handover.candidates.filter((item) => item.uid !== 'staff-ana'),
    };
    fakes.api.failNext('revokeGrant', 'GROUP_OWNER_INVALID');
    await click(screen.getByRole('button', { name: 'Encerrar papel' }));

    expect(
      await screen.findByText('O dono do grupo precisa ser líder ou cuidar do acesso.')
    ).toBeInTheDocument();
    await waitFor(() => expect(fakes.api.handoverRequests).toHaveLength(2));
    expect(fakes.api.handoverRequests[0]).toEqual({ grantId: 'grant-rui' });
    expect(await ownerSelect('Atendimento pt-BR')).toHaveValue('');
    expect(fakes.api.writes).toEqual([]);
  });

  it('EQ1 → EQ4 → EQ5 → EQ5b: grupo sem quem cuida aparece primeiro e abre a escolha', async () => {
    fakes.api.groups = [
      staffGroupView({ ownerUid: me.member.uid }),
      staffGroupView({
        id: 'group-1',
        name: 'Atendimento en',
        ownerUid: 'staff-tiago',
        ownerGap: { cause: 'roleTraining', roleId: 'supportLead', at: null },
      }),
    ];
    fakes.api.members = [
      ...fakes.api.members,
      staffMemberView({ uid: 'staff-tiago', displayName: 'Tiago B.' }),
    ];
    renderTeam(me);
    const groupsRow = await button(/^Grupos/);
    await waitFor(() => expect(groupsRow).toHaveTextContent('2 · 1 sem quem cuida'));
    expect(within(groupsRow).getByText('1 sem quem cuida').closest('.text-warn')).not.toBeNull();

    await click(groupsRow);
    const [first] = await screen.findAllByRole('button', { name: /^Atendimento/ });
    expect(first).toHaveTextContent('Atendimento en');
    expect(first).toHaveTextContent('sem quem cuida');

    if (!first) throw new Error('sem a linha do grupo');
    await click(first);
    expect(
      await screen.findByText(
        'O treinamento de Tiago B. como Líder de atendimento não foi feito, e ninguém cuida deste grupo. Até você escolher, só o Administrador de acesso e o Responsável põem pessoas e fazem a revisão.'
      )
    ).toBeInTheDocument();
    await click(await button('Escolher quem cuida'));
    const owner = await screen.findByRole('combobox', { name: 'Dono do grupo' });
    expect(owner).toHaveValue('');
    await choose(owner, 'staff-ana');
    await click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(fakes.api.writes).toEqual([
        {
          method: 'updateGroup',
          id: 'group-1',
          body: {
            name: 'Atendimento en',
            scope: { queues: [], locales: ['pt-BR'], destinations: [] },
            ownerUid: 'staff-ana',
          },
        },
      ])
    );
    expect(fakes.api.groups[1]).toMatchObject({ ownerUid: 'staff-ana', ownerGap: null });
  });

  it('EQ4: sem org.manage, não mostra Novo grupo (o servidor só deixa quem cuida de todos)', async () => {
    const lead = { ...me, permissions: ACCESS_ADMIN.filter((item) => item !== 'org.manage') };
    fakes.api.me = lead;
    renderTeam(lead);
    await click(await button(/^Grupos/));
    expect(await screen.findByText('Atendimento pt-BR')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Novo grupo' })).not.toBeInTheDocument();
  });
});
