import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { SupportCaseApiPort } from '../ports/supportCaseApiPort';
import type { SupportConversation } from '../types/supportCase';
import { SupportConversationView } from './SupportConversationView';

const api = vi.hoisted(() => ({
  diagnose: vi.fn(),
  open: vi.fn(),
  list: vi.fn(),
  conversation: vi.fn(),
  write: vi.fn(),
  returnTicket: vi.fn(),
}));
vi.mock('../factory', () => ({ getSupportCaseApi: () => api satisfies SupportCaseApiPort }));

const BASE: SupportConversation = {
  id: 'c1',
  code: 'AT-5HQ9-W2RD',
  topic: 'ticket_missing',
  role: 'requester',
  progress: 'answered',
  createdAt: '2026-12-07T17:02:00.000Z',
  updatedAt: '2026-12-07T17:09:00.000Z',
  subject: {
    type: 'ticket_order',
    id: 'o1',
    code: 'UG-7K4M-9XWR',
    title: 'Festa do Branco',
    startsAt: null,
    timeZone: null,
    city: null,
  },
  cause: null,
  returnRequest: null,
  reopenUntil: null,
  canWrite: true,
  messages: [
    {
      id: 'm1',
      from: 'person',
      teamName: null,
      text: 'Não aparece.',
      at: '2026-12-07T17:02:00.000Z',
    },
    { id: 'm2', from: 'team', teamName: 'Caio', text: 'Oi! Veja…', at: '2026-12-07T17:09:00.000Z' },
  ],
};

const setup = () => {
  const onChanged = vi.fn();
  render(<SupportConversationView caseId="c1" onChanged={onChanged} />);
  return onChanged;
};

describe('SupportConversationView (D54)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra protocolo, compra e quem respondeu, e envia a mensagem', async () => {
    api.conversation.mockResolvedValue(BASE);
    api.write.mockResolvedValue(BASE);
    const onChanged = setup();
    expect(await screen.findByText('AT-5HQ9-W2RD')).toBeTruthy();
    const about = screen.getByText(/^Protocolo do atendimento/);
    expect(about.textContent).toBe('Protocolo do atendimento, sobre a compra UG-7K4M-9XWR');
    expect(screen.getByText('Caio, do Use Guide')).toBeTruthy();
    expect(screen.queryByText(/Recebemos seu pedido/)).toBeNull();

    const field = screen.getByLabelText('Escreva uma mensagem') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Deu certo, obrigada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    await waitFor(() => expect(field.value).toBe(''));
    expect(api.write).toHaveBeenCalledWith('c1', 'Deu certo, obrigada');
    expect(onChanged).toHaveBeenCalledWith(BASE);
  });

  it('depósito recusado (D56): fala da conta, sem número de compra, e diz o que corrigir', async () => {
    const deposit: SupportConversation = {
      ...BASE,
      topic: 'deposit_refused',
      progress: 'received',
      subject: {
        ...BASE.subject,
        type: 'payment_account',
        id: 'k1',
        code: '',
        title: 'Duna Eventos',
      },
      messages: [],
    };
    api.conversation.mockResolvedValue(deposit);
    api.write.mockResolvedValue({ ...deposit, messages: BASE.messages });
    setup();
    expect(await screen.findByText(/sobre a conta de recebimento$/)).toBeTruthy();
    expect(screen.getByText(/Corrija a conta bancária em Ganhos/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Escreva uma mensagem'), { target: { value: 'Oi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    expect(await screen.findByText(/Recebemos seu pedido/)).toBeTruthy();
  });

  it('repasse parado (D57): diz o que falta e onde completar', async () => {
    api.conversation.mockResolvedValue({
      ...BASE,
      topic: 'payout_refused',
      progress: 'received',
      subject: { ...BASE.subject, type: 'payment_account', id: 'k1', code: '', title: 'Duna' },
      messages: [],
    });
    setup();
    expect(await screen.findByText(/Veja o que falta completar em Ganhos/)).toBeTruthy();
  });

  it('quem recebeu o ingresso confirma antes de devolver', async () => {
    api.conversation.mockResolvedValue({
      ...BASE,
      role: 'receiver',
      subject: { ...BASE.subject, id: null, code: 'UG-7K4M-9XWR-2' },
      returnRequest: { dueAt: '2026-12-08T17:09:00.000Z', open: true },
    });
    api.returnTicket.mockResolvedValue(BASE);
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Devolver ingresso' }));
    expect(api.returnTicket).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Devolver' }));
    await waitFor(() => expect(api.returnTicket).toHaveBeenCalledWith('c1'));
  });

  it('resolvido: diz até quando reabre, ou que terminou', async () => {
    api.conversation.mockResolvedValueOnce({
      ...BASE,
      progress: 'resolved',
      reopenUntil: '2026-12-14T17:00:00.000Z',
    });
    setup();
    expect(await screen.findByText(/até 14 de dez\., o atendimento reabre/)).toBeTruthy();
  });

  it('resolvido há mais de 7 dias: sem campo de mensagem', async () => {
    api.conversation.mockResolvedValueOnce({ ...BASE, progress: 'resolved', canWrite: false });
    setup();
    expect(await screen.findByText(/Este atendimento terminou/)).toBeTruthy();
    expect(screen.queryByLabelText('Escreva uma mensagem')).toBeNull();
  });
});
