import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import { StackSheet } from '../../layouts/stack/StackSheet';
import { Dialog } from '../Dialog';

const LABELS = { back: 'Voltar', close: 'Fechar', dialog: 'Perfil' };

/** Tela do Perfil com um botão que abre um `Dialog` (como "Editar avaliação"). */
function ProfileWithEdit({ nested = false }: { nested?: boolean }) {
  const [editing, setEditing] = useState(false);
  return (
    <StackSheet
      isOpen
      onClose={vi.fn()}
      onBack={vi.fn()}
      labels={LABELS}
      entries={[
        {
          key: 'reviews',
          title: 'Minhas avaliações',
          navBar: true,
          render: () => (
            <>
              <button type="button" onClick={() => setEditing(true)}>
                editar
              </button>
              <Dialog
                size="full"
                nested={nested}
                open={editing}
                onOpenChange={setEditing}
                title="Editar avaliação"
                description="Buggy do Preá"
              >
                <p>formulário</p>
              </Dialog>
            </>
          ),
        },
      ]}
    />
  );
}

/** Folha do horário com o cancelar dentro (folha com páginas). */
function SlotSheet() {
  const [canceling, setCanceling] = useState(false);
  return (
    <Dialog size="full" pages open onOpenChange={vi.fn()} title="Horário">
      <button type="button" onClick={() => setCanceling(true)}>
        cancelar horário
      </button>
      <Dialog size="full" open={canceling} onOpenChange={setCanceling} title="Cancelar?">
        <p>multa de 20%</p>
      </Dialog>
    </Dialog>
  );
}

/** Folha aberta e o login montado fora dela (na raiz do app). */
function LoginOverSheet({ sheet }: { sheet: boolean }) {
  return (
    <>
      <Dialog size="full" pages open={sheet} onOpenChange={vi.fn()} title="Receber ingresso">
        <p>ingresso</p>
      </Dialog>
      <Dialog size="full" joinOpenSheet open onOpenChange={vi.fn()} title="Entrar">
        <p>e-mail e senha</p>
      </Dialog>
    </>
  );
}

/** "Seus dados" com "Pagar" por cima; a compra pronta fecha as duas de uma vez. */
function Checkout() {
  const [step, setStep] = useState<'choose' | 'details' | 'pay'>('choose');
  return (
    <>
      <button type="button" onClick={() => setStep('details')}>
        continuar
      </button>
      <Dialog
        size="full"
        pages
        open={step !== 'choose'}
        onOpenChange={() => setStep('choose')}
        title="Seus dados"
      >
        <button type="button" onClick={() => setStep('pay')}>
          ir pagar
        </button>
        <Dialog
          size="full"
          pages
          open={step === 'pay'}
          onOpenChange={() => setStep('details')}
          title="Pagar"
        >
          <button type="button" onClick={() => setStep('choose')}>
            ver ingressos
          </button>
        </Dialog>
      </Dialog>
    </>
  );
}

const openSheets = () =>
  ((window.history.state as { ugSheets?: string[] } | null)?.ugSheets ?? []).length;

describe('uma folha por vez (DESIGN.md §8, D38)', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('Dialog aberto de dentro de uma folha em pilha entra como página dela, não como outra folha', async () => {
    render(<ProfileWithEdit />);
    fireEvent.click(screen.getByRole('button', { name: 'editar' }));
    expect(await screen.findByText('formulário')).toBeInTheDocument();
    expect(screen.getByText('Buggy do Preá')).toBeInTheDocument();
    // Uma folha só: o Perfil. O título da página vai para a barra da folha.
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getAllByText('Editar avaliação').length).toBeGreaterThan(0);
    expect(openSheets()).toBe(1);
  });

  it('o < da barra fecha a página e volta à tela de baixo', async () => {
    render(<ProfileWithEdit />);
    fireEvent.click(screen.getByRole('button', { name: 'editar' }));
    await screen.findByText('formulário');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByText('formulário')).toBeNull(), { timeout: 3000 });
    expect(screen.getByRole('button', { name: 'editar' })).toBeInTheDocument();
  });

  it('Esc e o voltar do sistema fecham só a página', async () => {
    render(<ProfileWithEdit />);
    fireEvent.click(screen.getByRole('button', { name: 'editar' }));
    await screen.findByText('formulário');
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByText('formulário')).toBeNull(), { timeout: 3000 });

    fireEvent.click(screen.getByRole('button', { name: 'editar' }));
    await screen.findByText('formulário');
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('formulário')).toBeNull(), { timeout: 3000 });
    expect(screen.getByRole('dialog', { name: 'Perfil' })).toBeInTheDocument();
  });

  it('com `nested` (por cima do modo portaria) continua folha', async () => {
    render(<ProfileWithEdit nested />);
    fireEvent.click(screen.getByRole('button', { name: 'editar' }));
    const sheet = await screen.findByRole('dialog', { name: 'Editar avaliação' });
    expect(within(sheet).getByText('formulário')).toBeInTheDocument();
  });

  it('folha com `pages` usa a barra da D33 e abre o Dialog de dentro como página', async () => {
    render(<SlotSheet />);
    expect(screen.getByRole('dialog', { name: 'Horário' })).toBeInTheDocument();
    // Na primeira tela o < fecha a folha (D33).
    expect(screen.getByRole('button', { name: i18n.t('common.close') })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'cancelar horário' }));
    expect(await screen.findByText('multa de 20%')).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('button', { name: i18n.t('settings.back') })).toBeInTheDocument();
  });

  it('login (`joinOpenSheet`) entra como página da folha aberta e, sem folha, é folha', async () => {
    const { unmount } = render(<LoginOverSheet sheet />);
    expect(await screen.findByText('e-mail e senha')).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    unmount();

    render(<LoginOverSheet sheet={false} />);
    expect(await screen.findByRole('dialog', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('fechar a folha e a página dela juntas tira as duas do histórico (D56)', async () => {
    render(<Checkout />);
    for (let round = 0; round < 2; round += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'continuar', hidden: true }));
      fireEvent.click(await screen.findByRole('button', { name: 'ir pagar' }));
      fireEvent.click(await screen.findByRole('button', { name: 'ver ingressos' }));
      await waitFor(() => expect(openSheets()).toBe(0));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
    }
  });

  it('voltar do sistema em "Pagar" volta para "Seus dados", sem fechar a compra', async () => {
    render(<Checkout />);
    fireEvent.click(screen.getByRole('button', { name: 'continuar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'ir pagar' }));
    await screen.findByRole('button', { name: 'ver ingressos' });
    expect(openSheets()).toBe(2);
    act(() => window.history.back());
    await waitFor(
      () => expect(screen.queryByRole('button', { name: 'ver ingressos' })).toBeNull(),
      {
        timeout: 3000,
      }
    );
    expect(screen.getByRole('button', { name: 'ir pagar' })).toBeInTheDocument();
    expect(openSheets()).toBe(1);
  });

  it('folha com páginas tirada da tela de uma vez (ex.: fechada arrastando no painel) devolve o fundo do app', async () => {
    const { rerender } = render(
      <Dialog size="full" pages open onOpenChange={vi.fn()} title="Horário">
        <p>reservas</p>
      </Dialog>
    );
    // Aberta, a folha leva o app atrás a virar cartão.
    await waitFor(() => expect(stackSheetProgress.get()).toBeGreaterThan(0.5), { timeout: 3000 });
    rerender(<p>painel</p>);
    await waitFor(() => expect(stackSheetProgress.get()).toBeLessThan(0.01), { timeout: 3000 });
  });
});
