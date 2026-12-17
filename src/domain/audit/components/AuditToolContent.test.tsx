import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { PushStack } from '../../../ui/layouts/stack/PushStack';
import type { InMemoryAuditApi } from '../adapters/inMemoryAuditApi';

const fakes = vi.hoisted(() => ({ audit: null as unknown as InMemoryAuditApi }));
vi.mock('../factory', () => ({ getAuditApi: () => fakes.audit }));

const { InMemoryAuditApi: Audit, auditEntryView } = await import('../adapters/inMemoryAuditApi');
const { AuditToolContent } = await import('./AuditToolContent');
const { useAuditConsoleStack } = await import('./useAuditConsoleStack');
const { auditPages } = await import('./auditPages');

/** Como na casca: a lista é a base e a entrada (AU2) entra por cima. */
function Tool({ permissions, wide = false }: { permissions: string[]; wide?: boolean }) {
  const stack = useAuditConsoleStack();
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        {
          key: 'tool',
          navBar: false,
          bare: true,
          render: () => <AuditToolContent permissions={permissions} wide={wide} />,
        },
        ...stack.entries,
      ]}
    />
  );
}

function renderTool(permissions: string[], wide = false) {
  return render(
    <I18nextProvider i18n={consoleI18n}>
      <Tool permissions={permissions} wide={wide} />
    </I18nextProvider>
  );
}

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

describe('Auditoria (AU1, AU2, PC5)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.audit = new Audit();
  });

  afterEach(async () => {
    await act(async () => {
      await auditPages.closeAll();
    });
    window.history.replaceState(null, '');
  });

  it('só as próprias entradas: sem escolha de escopo nem de área', async () => {
    renderTool(['audit.read.own']);
    expect(await screen.findByText('Aprovou Atendimento 2')).toBeInTheDocument();
    expect(screen.getByText('Elisa T. · para Lia S.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Quais entradas' })).not.toBeInTheDocument();
    expect(fakes.audit.queries).toEqual([{ scope: 'own' }]);
  });

  it('com todas as leituras, abre em "Todas" e filtra por área; "Da área" não tem filtro', async () => {
    renderTool(['audit.read.own', 'audit.read.area', 'audit.read.all']);
    const scopes = await screen.findByRole('group', { name: 'Quais entradas' });
    expect(within(scopes).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await click(screen.getByRole('button', { name: 'Acesso' }));
    await waitFor(() =>
      expect(fakes.audit.queries.at(-1)).toEqual({ scope: 'all', area: 'access' })
    );
    await click(within(scopes).getByRole('button', { name: 'Da área' }));
    await waitFor(() => expect(fakes.audit.queries.at(-1)).toEqual({ scope: 'area' }));
    expect(screen.queryByRole('group', { name: 'Área' })).not.toBeInTheDocument();
  });

  it('"Ver mais" pede a página seguinte pelo cursor', async () => {
    fakes.audit.pages = [
      { entries: [auditEntryView()], nextCursor: 'page-1' },
      {
        entries: [
          auditEntryView({
            id: 'entry-1',
            action: 'staff.group.create',
            target: { type: 'staffGroup', id: 'g', groupName: 'Compras' },
          }),
        ],
        nextCursor: null,
      },
    ];
    renderTool(['audit.read.own']);
    await click(await screen.findByRole('button', { name: 'Ver mais' }));
    expect(await screen.findByText('Criou grupo')).toBeInTheDocument();
    expect(fakes.audit.queries.at(-1)).toEqual({ scope: 'own', cursor: 'page-1' });
    expect(screen.queryByRole('button', { name: 'Ver mais' })).not.toBeInTheDocument();
  });

  it('falha ao ler: a mensagem do código e "Tentar novamente"', async () => {
    fakes.audit.failNext('NETWORK');
    renderTool(['audit.read.own']);
    expect(
      await screen.findByText('Sem internet. Confira a conexão e tente de novo.')
    ).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Aprovou Atendimento 2')).toBeInTheDocument();
  });

  it('AU2: tocar na linha abre a entrada inteira, só de leitura', async () => {
    renderTool(['audit.read.own']);
    await click(await screen.findByRole('button', { name: /Aprovou Atendimento 2/ }));
    const entry = await screen.findByLabelText('Entrada da Auditoria');
    expect(within(entry).getByText('Elisa T. · Responsável do produto')).toBeInTheDocument();
    expect(within(entry).getByText('Aprovou concessão')).toBeInTheDocument();
    expect(
      within(entry).getByText('concessão #gran… · Lia S. → Atendimento 2')
    ).toBeInTheDocument();
    expect(within(entry).getByText('Justificado')).toBeInTheDocument();
    expect(
      within(entry).getByText('sessão a1b… · Chrome · macOS · 201.17.*.*')
    ).toBeInTheDocument();
    expect(within(entry).getByText('req-0')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('AU2 da troca de dono (D46): o grupo não se repete no alvo e as marcas vêm depois da nota', async () => {
    fakes.audit.pages = [
      {
        entries: [
          auditEntryView({
            action: 'staff.group.owner',
            target: {
              type: 'staffGroup',
              id: 'group-1:staff-rui',
              groupName: 'Compras pt-BR',
              personUid: 'staff-rui',
              personName: 'Rui P.',
            },
            reason: 'contractEnded',
            flags: ['onOffboard'],
          }),
        ],
        nextCursor: null,
      },
    ];
    renderTool(['audit.read.own']);
    await click(await screen.findByRole('button', { name: /Trocou o dono do grupo/ }));
    const entry = await screen.findByLabelText('Entrada da Auditoria');
    expect(within(entry).getByText('grupo Compras pt-BR · para Rui P.')).toBeInTheDocument();
    const labels = within(entry)
      .getAllByRole('term')
      .map((term) => term.textContent);
    expect(labels.slice(0, 7)).toEqual([
      'Quem',
      'O quê',
      'Alvo',
      'Motivo',
      'Nota',
      'Marcas',
      'Quando',
    ]);
    expect(within(entry).getByText('no desligamento')).toBeInTheDocument();
  });

  it('PC5: no computador, a mesma lista em tabela', async () => {
    renderTool(['audit.read.own'], true);
    const table = await screen.findByRole('table', { name: 'Auditoria' });
    expect(within(table).getByText('Lia S. → Atendimento 2')).toBeInTheDocument();
    expect(within(table).getByText('Chrome · macOS')).toBeInTheDocument();
    expect(within(table).getAllByText('Responsável').length).toBeGreaterThan(0);
  });
});
