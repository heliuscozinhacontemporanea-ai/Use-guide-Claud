import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketWalletActions } from '../../hooks/useTicketWalletActions';
import type { Ticket } from '../../types/ticketing';

const find = vi.hoisted(() => vi.fn());
vi.mock('../../../user', () => ({ findUserByUsernameUseCase: find }));

import { TransferTicketSheet } from './TransferTicketSheet';

const TICKET = {
  id: 't2',
  purchaseCode: 'UG-7K4M-9XWR',
  position: 2,
  status: 'issued',
  eventSnapshot: { title: 'Luau na Duna', startsAt: '2026-12-26T23:00:00.000Z' },
} as Ticket;

function setup(ticket: Ticket | null, over: Partial<TicketWalletActions> = {}) {
  const actions = {
    transferTicket: ticket,
    setTransferTicket: vi.fn(),
    submitTransfer: vi.fn().mockResolvedValue(undefined),
    submitReturn: vi.fn().mockResolvedValue(undefined),
    reloadWallet: vi.fn(),
    ...over,
  };
  const onDone = vi.fn();
  render(<TransferTicketSheet actions={actions as never} onDone={onDone} />);
  return { actions, onDone };
}

describe('TransferTicketSheet (D54)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra de qual ingresso é e até quando dá para transferir, na hora do evento', () => {
    setup({
      ...TICKET,
      transferUntil: '2026-12-26T21:00:00.000Z',
      eventSnapshot: {
        title: 'Luau na Duna',
        startsAt: '2026-12-26T23:00:00.000Z',
        endsAt: '2026-12-27T03:00:00.000Z',
        timeZone: 'America/Manaus',
        city: 'Manaus',
      },
    } as Ticket);
    expect(screen.getByText('Luau na Duna')).toBeTruthy();
    expect(screen.getByText('UG-7K4M-9XWR-2')).toBeTruthy();
    expect(screen.getByText(/^Você pode transferir até sáb\., 26 de dez\., 17:00/)).toBeTruthy();
  });

  it('sem ingresso escolhido, não abre', () => {
    setup(null);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('acha a conta pelo @, mostra quem é e só então transfere', async () => {
    find.mockResolvedValue({ username: 'bia.souza', displayName: 'Bia Souza', photoURL: null });
    const { actions, onDone } = setup(TICKET);
    const page = screen.getByRole('dialog', { name: 'Transferir' });
    fireEvent.change(within(page).getByRole('textbox'), { target: { value: '@bia.souza' } });
    fireEvent.click(within(page).getByRole('button', { name: i18n.t('username.transfer.search') }));
    expect(await within(page).findByText('Bia Souza')).toBeTruthy();
    expect(actions.submitTransfer).not.toHaveBeenCalled();
    fireEvent.click(
      within(page).getByRole('button', {
        name: i18n.t('username.transfer.confirm', { username: 'bia.souza' }),
      })
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(actions.submitTransfer).toHaveBeenCalledWith('bia.souza');
  });

  it('se a transferência falha, diz por quê e não avisa que terminou', async () => {
    find.mockResolvedValue({ username: 'bia.souza', displayName: 'Bia Souza', photoURL: null });
    const { onDone } = setup(TICKET, {
      submitTransfer: vi
        .fn()
        .mockRejectedValue(Object.assign(new Error('x'), { code: 'RATE_LIMITED' })),
    });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'bia.souza' } });
    fireEvent.click(screen.getByRole('button', { name: i18n.t('username.transfer.search') }));
    fireEvent.click(
      await screen.findByRole('button', {
        name: i18n.t('username.transfer.confirm', { username: 'bia.souza' }),
      })
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      i18n.t('username.transfer.errors.RATE_LIMITED')
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it('ingresso recebido só volta para quem comprou; cancelar fecha sem devolver', async () => {
    const received = {
      ...TICKET,
      receivedFrom: { username: 'ana.lima', displayName: 'Ana Lima' },
    } as Ticket;
    const { actions, onDone } = setup(received);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(actions.setTransferTicket).toHaveBeenCalledWith(null);
    expect(actions.submitReturn).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', {
        name: i18n.t('username.transfer.returnConfirm', { name: '@ana.lima' }),
      })
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(actions.submitReturn).toHaveBeenCalledTimes(1);
  });
});
