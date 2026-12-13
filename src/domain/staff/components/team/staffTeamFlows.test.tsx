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
        { method: 'offboardMember', id: 'staff-rui', body: { reason: 'leftCompany' } },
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
        { method: 'revokeGrant', id: 'grant-rui', body: { reason: 'roleChange' } },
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
        { method: 'revokeGrant', id: 'grant-lia', body: { reason: 'roleChange' } },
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
