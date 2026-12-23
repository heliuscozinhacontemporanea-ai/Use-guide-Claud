import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketWalletActions } from '../../hooks/useTicketWalletActions';
import type { Ticket } from '../../types/ticketing';
import { TicketPassSheet } from './TicketPassSheet';

const TICKET = {
  id: 't2',
  purchaseCode: 'UG-7K4M-9XWR',
  position: 2,
  purchaseSize: 3,
  holderName: 'Bia Souza',
  status: 'issued',
  eventSnapshot: {
    title: 'Luau na Duna',
    startsAt: '2026-12-26T23:00:00.000Z',
    endsAt: '2026-12-27T02:00:00.000Z',
    timeZone: 'America/Fortaleza',
  },
} as Ticket;

function setup(ticket: Ticket, actions: Partial<TicketWalletActions> = {}, canTransfer = false) {
  const showQr = vi.fn();
  const setTransferTicket = vi.fn();
  render(
    <TicketPassSheet
      ticket={ticket}
      actions={
        {
          busy: false,
          feedback: null,
          qrPreview: null,
          showQr,
          setTransferTicket,
          ...actions,
        } as never
      }
      canTransfer={canTransfer}
      onClose={vi.fn()}
    />
  );
  return { showQr, setTransferTicket };
}

const qrPreview = {
  ticketId: 't2',
  dataUrl: 'data:image/png;base64,AA==',
  code: '4F7KX2MP',
  codeVisibleFrom: null,
};

describe('TicketPassSheet (D54)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra o número com a posição, o QR Code e o Código de segurança', () => {
    const { showQr } = setup(TICKET, { qrPreview });
    expect(showQr).toHaveBeenCalledTimes(1);
    expect(screen.getByText('UG-7K4M-9XWR-2')).toBeTruthy();
    expect(screen.getByText('Ingresso 2 de 3')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'QR Code do ingresso UG-7K4M-9XWR-2' })).toBeTruthy();
    expect(screen.getByText('Código de segurança')).toBeTruthy();
    expect(screen.getByText('INGR:4F7KX2MP')).toBeTruthy();
    expect(screen.getByText('Bia Souza')).toBeTruthy();
    // 23:00 UTC é 20:00 em Fortaleza.
    expect(screen.getByText(/20:00/)).toBeTruthy();
  });

  it('antes do dia, diz quando o código aparece', () => {
    setup(TICKET, {
      qrPreview: { ...qrPreview, code: null, codeVisibleFrom: '2026-12-26T03:00:00.000Z' },
    });
    expect(screen.getByText(/aparece no dia do evento, a partir de/)).toBeTruthy();
    expect(screen.queryByText('Código de segurança')).toBeNull();
  });

  it('se o QR Code falha, diz o motivo; ingresso já usado não pede QR Code', () => {
    setup(TICKET, { feedback: { type: 'error', message: 'Sem conexão.' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão.');
    const { showQr } = setup({ ...TICKET, status: 'checked_in' } as Ticket);
    expect(showQr).not.toHaveBeenCalled();
    expect(screen.getByText(i18n.t('ticketWallet.ticketStatus.checked_in'))).toBeTruthy();
  });

  it('oferece transferir só dentro do prazo', () => {
    const { setTransferTicket } = setup(TICKET, { qrPreview }, true);
    fireEvent.click(screen.getByRole('button', { name: 'Transferir' }));
    expect(setTransferTicket).toHaveBeenCalledWith(TICKET);
  });

  it('depois de transferido, a página diz para quem foi, sem QR Code', () => {
    const { showQr } = setup(
      { ...TICKET, status: 'transferred' },
      { feedback: { type: 'success', message: 'Ingresso enviado para @rafa.c.' } }
    );
    expect(screen.getByText('Ingresso enviado para @rafa.c.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Transferir' })).toBeNull();
    expect(showQr).not.toHaveBeenCalled();
  });
});
