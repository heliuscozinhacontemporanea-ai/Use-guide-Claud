import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import { StackSheet } from './StackSheet';
import type { StackEntry } from './stackTypes';

const ENTRIES: StackEntry[] = [
  {
    key: 'main',
    title: 'Perfil',
    navBar: true,
    render: () => (
      <>
        <button type="button">primeiro</button>
        <button type="button">último</button>
      </>
    ),
  },
];
const LABELS = { back: 'Voltar', close: 'Fechar', dialog: 'Perfil' };

function Page({ open, onClose = vi.fn() }: { open: boolean; onClose?: () => void }) {
  return (
    <>
      <button type="button">abrir</button>
      <StackSheet
        isOpen={open}
        onClose={onClose}
        onBack={vi.fn()}
        entries={ENTRIES}
        labels={LABELS}
      />
    </>
  );
}

/** A central de notificações leva ao Perfil: as duas mudam no mesmo toque. */
function Swap({ profile, center = !profile }: { profile: boolean; center?: boolean }) {
  return (
    <>
      <StackSheet
        isOpen={center}
        onClose={vi.fn()}
        onBack={vi.fn()}
        entries={[{ key: 'center', title: 'Notificações', navBar: true, render: () => null }]}
        labels={{ ...LABELS, dialog: 'Notificações' }}
      />
      <StackSheet
        isOpen={profile}
        onClose={vi.fn()}
        onBack={vi.fn()}
        entries={ENTRIES}
        labels={LABELS}
      />
    </>
  );
}

describe('StackSheet', () => {
  it('foco vai para a folha ao abrir, circula dentro dela com Tab e volta ao botão que abriu', () => {
    const { rerender } = render(<Page open={false} />);
    const opener = screen.getByRole('button', { name: 'abrir' });
    opener.focus();
    rerender(<Page open />);
    const dialog = screen.getByRole('dialog', { name: 'Perfil' });
    expect(document.activeElement).toBe(dialog);

    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fechar' }));
    screen.getByRole('button', { name: 'último' }).focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fechar' }));
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'último' }));

    rerender(<Page open={false} />);
    expect(document.activeElement).toBe(opener);
  });

  it('o recorte arredondado vale para a folha inteira, inclusive as páginas que deslizam (Safari)', () => {
    render(<Page open />);
    expect(screen.getByRole('dialog').className).toContain(
      '[clip-path:inset(0_round_var(--radius-sheet)_var(--radius-sheet)_0_0)]'
    );
  });

  it('Esc na primeira tela fecha a folha', () => {
    const onClose = vi.fn();
    render(<Page open onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('tela feita para digitar marca o campo com data-autofocus: o foco vai para ele e volta a quem abriu', () => {
    const entries: StackEntry[] = [
      {
        key: 'search',
        title: 'Buscar',
        navBar: true,
        render: () => <input aria-label="campo" data-autofocus="" />,
      },
    ];
    const sheet = (open: boolean) => (
      <>
        <button type="button">lupa</button>
        <StackSheet
          isOpen={open}
          onClose={vi.fn()}
          onBack={vi.fn()}
          entries={entries}
          labels={{ back: 'Voltar', close: 'Fechar', dialog: 'Buscar' }}
        />
      </>
    );
    const { rerender } = render(sheet(false));
    const opener = screen.getByRole('button', { name: 'lupa' });
    opener.focus();
    rerender(sheet(true));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'campo' }));
    rerender(sheet(false));
    expect(document.activeElement).toBe(opener);
  });

  describe('uma folha dá lugar a outra', () => {
    afterEach(() => stackSheetProgress.jump(0));

    it('a que sai é desmontada e o fundo continua cartão', async () => {
      const { rerender } = render(<Swap profile={false} />);
      await waitFor(() => expect(stackSheetProgress.get()).toBeGreaterThan(0.99), {
        timeout: 3000,
      });
      rerender(<Swap profile />);
      expect(screen.getByRole('dialog', { name: 'Perfil' })).toBeInTheDocument();
      await waitFor(
        () => expect(screen.queryByRole('dialog', { name: 'Notificações' })).toBeNull(),
        { timeout: 3000 }
      );
      expect(stackSheetProgress.get()).toBeGreaterThan(0.99);
    });

    it('fechada a que entrou, o fundo volta e ela também é desmontada', async () => {
      const { rerender } = render(<Swap profile={false} />);
      await waitFor(() => expect(stackSheetProgress.get()).toBeGreaterThan(0.99), {
        timeout: 3000,
      });
      rerender(<Swap profile />);
      await waitFor(
        () => expect(screen.queryByRole('dialog', { name: 'Notificações' })).toBeNull(),
        { timeout: 3000 }
      );
      rerender(<Swap profile={false} center={false} />);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
      expect(stackSheetProgress.get()).toBeLessThan(0.01);
    });
  });
});
